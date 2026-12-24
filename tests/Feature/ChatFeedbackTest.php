<?php

namespace Tests\Feature;

use App\Models\ChatQuestion;
use App\Models\News;
use App\Services\Rag\RagOrchestratorService;
use App\Services\Rag\YayasanAssistantAgent;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Ai\Embeddings;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class ChatFeedbackTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @param  array<string, float>  $scores  Score per deterministic key.
     */
    private function fakeSearch(array $scores): void
    {
        Embeddings::fake();
        Http::fake(['*points/search*' => Http::response(['result' => array_map(
            fn (string $key, float $score): array => [
                'id' => $key,
                'score' => $score,
                'payload' => ['deterministic_key' => $key, 'chunk_text' => "Isi {$key}"],
            ],
            array_keys($scores),
            $scores,
        )])]);
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function streamLines(string $message): array
    {
        $content = $this->postJson(route('chatbot.stream'), ['message' => $message])
            ->assertOk()
            ->assertHeader('X-Accel-Buffering', 'no')
            ->streamedContent();

        return array_map(fn (string $line): array => json_decode($line, true), explode("\n", trim($content)));
    }

    public function test_stream_sends_the_answer_in_pieces_then_links_and_a_rating_token(): void
    {
        $news = News::factory()->create(['title' => 'Medali Emas', 'slug' => 'medali-emas', 'published_at' => now()->subDay()]);
        $this->fakeSearch(["news_{$news->id}_chunk_0" => 0.9, 'site_contact' => 0.7]);
        YayasanAssistantAgent::fake(['Medali emas diraih siswa SMA.']);

        $lines = $this->streamLines('Siapa peraih medali emas?');
        $done = array_pop($lines);

        $this->assertSame('Medali emas diraih siswa SMA.', trim(implode('', array_column($lines, 'text'))));
        $this->assertSame('done', $done['type']);
        $this->assertFalse($done['refused']);
        $this->assertSame([['title' => 'Medali Emas', 'url' => '/berita/medali-emas']], $done['links']);
        $this->assertDatabaseHas('chat_questions', ['token' => $done['token'], 'is_answered' => true]);
    }

    public function test_unanswered_question_is_logged_without_source_links(): void
    {
        $this->fakeSearch(['site_contact' => 0.8]);
        YayasanAssistantAgent::fake([RagOrchestratorService::REFUSAL]);

        $done = collect($this->streamLines('Berapa biaya SPP SMA?'))->last();

        $this->assertTrue($done['refused']);
        $this->assertSame([], $done['links']);
        $this->assertDatabaseHas('chat_questions', ['question' => 'Berapa biaya SPP SMA?', 'is_answered' => false]);
    }

    public function test_stream_reports_an_error_line_when_the_search_fails(): void
    {
        Embeddings::fake();
        Http::fake(['*points/search*' => Http::response([], 500)]);

        $lines = $this->streamLines('Apa visi yayasan?');

        $this->assertSame(['error'], array_column($lines, 'type'));
        $this->assertDatabaseCount('chat_questions', 0);
    }

    public function test_greetings_are_not_logged(): void
    {
        $done = collect($this->streamLines('Halo, selamat pagi!'))->last();

        $this->assertNull($done['token']);
        $this->assertDatabaseCount('chat_questions', 0);
    }

    #[DataProvider('personalData')]
    public function test_personal_data_is_masked_before_storage(string $question, string $stored): void
    {
        $this->assertSame($stored, ChatQuestion::record($question, 'Jawaban.', true)->question);
    }

    /**
     * @return array<string, array{string, string}>
     */
    public static function personalData(): array
    {
        return [
            'phone' => ['Hubungi saya di 0812-3456-7890 ya', 'Hubungi saya di [nomor] ya'],
            'international phone' => ['WA +62 812 3456 7890', 'WA [nomor]'],
            'email' => ['Kirim ke budi@example.com', 'Kirim ke [email]'],
            'school year stays' => ['PPDB 2027/2028 kapan?', 'PPDB 2027/2028 kapan?'],
        ];
    }

    public function test_visitor_can_rate_an_answer(): void
    {
        $question = ChatQuestion::factory()->create();

        $this->postJson(route('chatbot.rate', $question->token), ['rating' => -1])->assertNoContent();
        $this->assertSame(-1, $question->fresh()->rating);

        $this->postJson(route('chatbot.rate', $question->token), ['rating' => 5])->assertUnprocessable();
        $this->postJson(route('chatbot.rate', $question->id), ['rating' => 1])->assertNotFound();
    }

    public function test_questions_past_the_retention_period_are_pruned(): void
    {
        config(['rag.question_retention_days' => 90]);
        $old = ChatQuestion::factory()->create(['created_at' => now()->subDays(91)]);
        $recent = ChatQuestion::factory()->create(['created_at' => now()->subDays(89)]);

        $this->artisan('model:prune', ['--model' => [ChatQuestion::class]])->assertSuccessful();

        $this->assertModelMissing($old);
        $this->assertModelExists($recent);
    }
}
