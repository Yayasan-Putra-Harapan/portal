<?php

namespace App\Services\Rag;

use App\Models\RagTelemetryLog;
use Generator;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Laravel\Ai\Messages\Message;
use Laravel\Ai\Streaming\Events\TextDelta;
use RuntimeException;

class RagOrchestratorService
{
    public const REFUSAL = 'Mohon maaf, informasi mengenai hal tersebut belum tersedia pada basis data resmi yayasan kami. Silakan menghubungi kontak administrasi yayasan untuk informasi lebih lanjut.';

    private const REFUSAL_MARKER = 'belum tersedia pada basis data resmi yayasan';

    public function __construct(
        private EmbeddingService $embedder,
        private QdrantVectorService $qdrant,
        private ContentListingService $listing,
        private SourceLinkService $links,
    ) {}

    /**
     * Embed the question and fetch the Top-K closest published chunks.
     *
     * A follow-up such as "berapa biayanya?" has no subject of its own, so it
     * is searched both as written and together with the previous question.
     *
     * @param  array<int, array{role: string, text: string}>  $history
     * @param  bool  $includeListing  False returns only the Top-K vector search results.
     * @return array{hits: array<int, array<string, mixed>>, embedding_ms: float, vector_db_ms: float}
     */
    public function retrieve(string $question, array $history = [], bool $includeListing = true): array
    {
        $step = microtime(true);
        $previousQuestion = collect($history)->where('role', 'user')->last()['text'] ?? null;
        $queryVectors = $this->embedder->embedQuestions(array_values(array_filter([
            $question,
            $previousQuestion !== null ? "{$previousQuestion} {$question}" : null,
        ])));
        $embeddingMs = $this->elapsedMs($step);

        $step = microtime(true);
        $now = now()->timestamp;
        $filter = [
            ['key' => 'is_published', 'match' => ['value' => true]],
            ['key' => 'published_at_ts', 'range' => ['lte' => $now]],
            ['key' => 'expires_at_ts', 'range' => ['gt' => $now]],
        ];
        $hits = $includeListing ? $this->listing->hitsFor($question) : [];

        foreach ($queryVectors as $queryVector) {
            $hits = [...$hits, ...$this->qdrant->searchTopK($queryVector, (int) config('rag.top_k'), $filter)];
        }

        $hits = collect($hits)
            ->sortByDesc(fn (array $hit): float => (float) ($hit['score'] ?? 0))
            ->unique(fn (array $hit): string => (string) ($hit['payload']['deterministic_key'] ?? $hit['id'] ?? ''))
            ->values()
            ->all();
        $vectorDbMs = $this->elapsedMs($step);

        return ['hits' => $hits, 'embedding_ms' => $embeddingMs, 'vector_db_ms' => $vectorDbMs];
    }

    /**
     * Keep only hits that clear the relevance gate.
     *
     * A hit-set is relevant when its best hit clears `rag.min_score`. The
     * optional margin (`rag.min_margin`, default 0) additionally requires the
     * best hit to stand out from the average of the retrieved set.
     *
     * @param  array<int, array<string, mixed>>  $hits
     * @return array<int, array<string, mixed>>
     */
    public function relevantHits(array $hits): array
    {
        if ($hits === []) {
            return [];
        }

        $scores = array_map(fn (array $hit): float => (float) ($hit['score'] ?? 0), $hits);
        $best = max($scores);
        $average = array_sum($scores) / count($scores);
        $margin = (float) config('rag.min_margin');

        if ($best < (float) config('rag.min_score') || ($best - $average) < $margin) {
            return [];
        }

        $threshold = (float) config('rag.similarity_threshold');

        return array_values(array_filter(
            $hits,
            fn (array $hit): bool => (float) ($hit['score'] ?? 0) >= $threshold,
        ));
    }

    /**
     * Answer a visitor question from the indexed knowledge base.
     *
     * @param  array<int, array{role: string, text: string}>  $history  Earlier turns, oldest first.
     * @return array{answer: string, sources: array<int, string>, contexts: array<int, string>, refused: bool, small_talk: bool, links: list<array{title: string, url: string}>}
     */
    public function ask(string $question, array $history = []): array
    {
        $answer = $this->run($question, $history, stream: false);

        foreach ($answer as $piece) {
            // Drained for its return value.
        }

        return $answer->getReturn();
    }

    /**
     * Like ask(), but yields the answer in pieces while the model writes it.
     *
     * @param  array<int, array{role: string, text: string}>  $history  Earlier turns, oldest first.
     * @return Generator<int, string, mixed, array{answer: string, sources: array<int, string>, contexts: array<int, string>, refused: bool, small_talk: bool, links: list<array{title: string, url: string}>}>
     */
    public function stream(string $question, array $history = []): Generator
    {
        return $this->run($question, $history, stream: true);
    }

    /**
     * @param  array<int, array{role: string, text: string}>  $history
     * @return Generator<int, string, mixed, array{answer: string, sources: array<int, string>, contexts: array<int, string>, refused: bool, small_talk: bool, links: list<array{title: string, url: string}>}>
     */
    private function run(string $question, array $history, bool $stream): Generator
    {
        if (($reply = $this->smallTalkReply($question)) !== null) {
            yield $reply;

            return ['answer' => $reply, 'sources' => [], 'contexts' => [], 'refused' => false, 'small_talk' => true, 'links' => []];
        }

        $startedAt = microtime(true);
        $llmGenerationMs = null;

        $retrieval = $this->retrieve($question, $history);
        $hits = $this->relevantHits($retrieval['hits']);

        $sources = $this->sourcesFromHits($hits);
        $contexts = array_values(array_filter(array_map(
            fn (array $hit): string => (string) ($hit['payload']['chunk_text'] ?? ''),
            $hits,
        )));
        $refused = $hits === [];

        if ($refused) {
            $answer = self::REFUSAL;

            yield $answer;
        } else {
            $step = microtime(true);
            $answer = yield from $this->generateAnswer($question, $contexts, $history, $stream);
            $llmGenerationMs = $this->elapsedMs($step);
            $refused = str_contains($answer, self::REFUSAL_MARKER);
        }

        RagTelemetryLog::create([
            'operation_type' => 'chat_query',
            'reference_id' => null,
            'chunk_size_config' => (int) config('rag.chunk_size'),
            'top_k_config' => (int) config('rag.top_k'),
            'preprocess_ms' => null,
            'embedding_ms' => $retrieval['embedding_ms'],
            'vector_db_ms' => $retrieval['vector_db_ms'],
            'llm_generation_ms' => $llmGenerationMs,
            'total_latency_ms' => $this->elapsedMs($startedAt),
            'retrieved_keys' => $sources,
        ]);

        return [
            'answer' => $answer,
            'sources' => $sources,
            'contexts' => $contexts,
            'refused' => $refused,
            'small_talk' => false,
            'links' => $refused ? [] : $this->links->forHits($hits),
        ];
    }

    /**
     * Generate the answer, reusing it while the question, conversation, and
     * retrieved context (including today's date) are all unchanged.
     *
     * @param  array<int, string>  $contexts
     * @param  array<int, array{role: string, text: string}>  $history
     * @return Generator<int, string, mixed, string>
     */
    private function generateAnswer(string $question, array $contexts, array $history, bool $stream): Generator
    {
        $agent = new YayasanAssistantAgent(implode("\n\n---\n\n", $contexts));
        $ttl = (int) config('rag.answer_cache_ttl');
        $cacheKey = 'rag-answer:'.hash('sha256', (string) json_encode([
            $agent->instructions(),
            Str::of($question)->lower()->squish()->toString(),
            $history,
        ]));

        if ($ttl > 0 && is_string($cached = Cache::get($cacheKey))) {
            yield $cached;

            return $cached;
        }

        $agent = $agent->withMessages(array_map(
            fn (array $turn): Message => new Message($turn['role'], $turn['text']),
            $history,
        ));
        $providers = config('rag.llm_providers');

        if ($stream) {
            $answer = '';

            foreach ($agent->stream($question, provider: $providers) as $event) {
                if ($event instanceof TextDelta) {
                    $answer .= $event->delta;

                    yield $event->delta;
                }
            }

            $answer = trim($answer);
        } else {
            $answer = trim($agent->prompt($question, provider: $providers)->text);
        }

        if ($answer === '') {
            throw new RuntimeException('Model tidak menghasilkan jawaban.');
        }

        if ($ttl > 0) {
            Cache::put($cacheKey, $answer, $ttl);
        }

        return $answer;
    }

    /**
     * @param  array<int, array<string, mixed>>  $hits
     * @return array<int, string>
     */
    public function sourcesFromHits(array $hits): array
    {
        return array_values(array_filter(array_map(
            fn (array $hit): ?string => $hit['payload']['deterministic_key'] ?? null,
            $hits,
        )));
    }

    /**
     * Answer simple greetings and courtesies without paying for retrieval.
     */
    private function smallTalkReply(string $question): ?string
    {
        $normalized = Str::of($question)
            ->lower()
            ->replaceMatches('/[^\p{L}\p{N}\s]+/u', ' ')
            ->squish()
            ->toString();

        if ($normalized === '') {
            return null;
        }

        $tokens = explode(' ', $normalized);
        $fillers = ['kak', 'kakak', 'bu', 'ibu', 'pak', 'bapak', 'min', 'admin', 'semua', 'yayasan', 'saudara', 'ya', 'yah', 'deh', 'dong'];
        $greetingFillers = [...$fillers, 'halo', 'hallo', 'helo', 'hai', 'hi', 'hello', 'hey', 'permisi', 'punten', 'sampurasun', 'selamat', 'pagi', 'siang', 'sore', 'malam'];

        $core = array_values(array_diff($tokens, $fillers));
        $content = array_values(array_diff($tokens, $greetingFillers));

        $greetingWords = [
            'halo', 'hallo', 'helo', 'hai', 'hi', 'hello', 'hey', 'permisi', 'punten', 'sampurasun',
            'selamat', 'pagi', 'siang', 'sore', 'malam', 'apa', 'kabar',
            'assalamualaikum', 'asalamualaikum', 'assalamu', 'alaikum', 'warahmatullahi', 'wabarakatuh', 'wr', 'wb',
        ];

        if ($core !== [] && array_diff($core, $greetingWords) === []) {
            if (array_intersect($core, ['assalamualaikum', 'asalamualaikum', 'assalamu', 'alaikum']) !== []) {
                return "Wa'alaikumussalam warahmatullahi wabarakatuh. Selamat datang di Asisten Virtual Yayasan Pendidikan Islam Putra Harapan Purwokerto. Saya siap membantu informasi seputar profil yayasan, program pendidikan, berita, pengumuman, dan agenda. Silakan tulis pertanyaan Anda, ya.";
            }

            return 'Halo! Selamat datang di Asisten Virtual Yayasan Pendidikan Islam Putra Harapan Purwokerto. Saya siap membantu Anda mencari informasi seputar profil yayasan, program pendidikan, berita, pengumuman, dan agenda. Silakan tulis pertanyaan Anda, ya.';
        }

        $thanksWords = [
            'terima', 'kasih', 'makasih', 'thanks', 'thank', 'you', 'trims', 'banyak',
            'atas', 'info', 'infonya', 'informasinya', 'bantuan', 'bantuannya', 'jawaban', 'jawabannya',
        ];

        if ($content !== []
            && array_intersect($content, ['terima', 'kasih', 'makasih', 'thanks', 'thank', 'trims']) !== []
            && array_diff($content, $thanksWords) === []) {
            return 'Terima kasih kembali! Senang bisa membantu Anda. Jika masih ada yang ingin ditanyakan seputar Yayasan Pendidikan Islam Putra Harapan Purwokerto, silakan sampaikan, ya.';
        }

        $farewellWords = ['sampai', 'jumpa', 'ketemu', 'dadah', 'bye', 'goodbye', 'see', 'you', 'selamat', 'tinggal'];

        if ($content !== [] && array_diff($content, $farewellWords) === [] && (
            array_intersect($content, ['dadah', 'bye', 'goodbye']) !== []
            || (in_array('sampai', $content, true) && array_intersect($content, ['jumpa', 'ketemu']) !== [])
            || (in_array('selamat', $content, true) && in_array('tinggal', $content, true))
            || (in_array('see', $content, true) && in_array('you', $content, true))
        )) {
            return 'Sama-sama! Terima kasih telah berkunjung ke portal Yayasan Pendidikan Islam Putra Harapan Purwokerto. Semoga harimu menyenangkan!';
        }

        $selfWords = [
            'kamu', 'anda', 'kau', 'nama', 'namamu', 'siapa', 'bisa', 'dapat', 'bantu', 'membantu',
            'apa', 'saja', 'yang', 'dilakukan', 'fitur', 'layanan', 'tentang', 'dirimu', 'ini', 'itu',
        ];
        $hasSelfSubject = array_intersect($content, ['kamu', 'anda', 'kau', 'dirimu', 'namamu']) !== [];
        $hasHelpAsk = array_intersect($content, ['bantu', 'membantu']) !== [] && array_intersect($content, ['bisa', 'dapat']) !== [];

        $isIntro = $content !== []
            && array_diff($content, $selfWords) === []
            && (($hasSelfSubject && array_intersect($content, ['siapa', 'bantu', 'membantu', 'bisa', 'dapat', 'fitur', 'layanan']) !== []) || $hasHelpAsk);

        if ($isIntro) {
            return 'Halo! Saya Asisten Virtual Yayasan Pendidikan Islam Putra Harapan Purwokerto. Saya bisa membantu Anda mencari informasi seputar profil yayasan, program pendidikan, berita, pengumuman, agenda kegiatan, dan kontak resmi. Silakan tanyakan apa yang ingin Anda ketahui, ya.';
        }

        return null;
    }

    private function elapsedMs(float $startedAt): float
    {
        return round((microtime(true) - $startedAt) * 1000, 2);
    }
}
