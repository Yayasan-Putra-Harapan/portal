<?php

namespace App\Console\Commands;

use App\ContentType;
use App\Jobs\SyncContentVectorJob;
use App\Models\Concerns\IndexableContent;
use App\Services\Rag\RagOrchestratorService;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

#[Signature('rag:evaluate
    {--chunk-size=500 : Target ukuran chunk (token)}
    {--overlap=50 : Overlap antar chunk (token)}
    {--top-k=3 : Jumlah chunk yang diambil}
    {--limit=0 : Batasi jumlah pertanyaan (0 = semua)}
    {--delay=1 : Jeda antar pertanyaan dalam detik}
    {--skip-index : Jangan re-index konten (mis. hanya mengubah Top-K)}')]
#[Description('Re-index konten lalu hitung Hit Rate@K untuk 24 pertanyaan in-scope')]
class RagEvaluate extends Command
{
    private const DATASET = 'tests/rag_evaluation/evaluation_questions.json';

    private const OUTPUT_DIR = 'app/rag_evaluation';

    public function handle(RagOrchestratorService $rag): int
    {
        $chunkSize = (int) $this->option('chunk-size');
        $overlap = (int) $this->option('overlap');
        $topK = (int) $this->option('top-k');
        $limit = (int) $this->option('limit');
        $delayMicros = (int) round(((float) $this->option('delay')) * 1_000_000);

        $datasetPath = base_path(self::DATASET);

        if (! File::exists($datasetPath)) {
            $this->error("Dataset tidak ditemukan: {$datasetPath}");

            return self::FAILURE;
        }

        $questions = collect(json_decode(File::get($datasetPath), true)['questions'])
            ->where('type', 'in-scope')
            ->values();

        if ($limit > 0) {
            $questions = $questions->take($limit);
        }

        config([
            'rag.chunk_size' => $chunkSize,
            'rag.chunk_overlap' => $overlap,
            'rag.top_k' => $topK,
        ]);

        $contents = $this->allContents();
        $prefixes = $contents->mapWithKeys(
            fn (IndexableContent $content): array => [
                (string) $content->getAttribute('slug') => "{$content->ragCategory()}_{$content->getKey()}_",
            ],
        );

        $this->info("Re-indexing {$contents->count()} konten (chunk={$chunkSize}, overlap={$overlap}, top_k={$topK})...");

        if ($this->option('skip-index')) {
            $this->warn('Re-index dilewati (--skip-index); memakai vektor yang sudah ada.');
        } else {
            $bar = $this->output->createProgressBar($contents->count());

            foreach ($contents as $content) {
                retry(3, fn () => SyncContentVectorJob::dispatchSync($content->getMorphClass(), $content->getKey()), 2000);
                $bar->advance();
            }

            $bar->finish();
        }

        $this->newLine(2);

        $rows = [];
        $latencies = [];

        foreach ($questions as $index => $question) {
            $retrieval = retry(3, fn (): array => $rag->retrieve($question['question']), 2000);
            $keys = $rag->sourcesFromHits($retrieval['hits']);
            $prefix = $prefixes->get($question['expected_content']);

            $hit = $prefix !== null && collect($keys)->contains(
                fn (string $key): bool => Str::startsWith($key, $prefix),
            );

            $latencies[] = $retrieval['embedding_ms'] + $retrieval['vector_db_ms'];

            $rows[] = [
                'id' => $question['id'],
                'expected_content' => $question['expected_content'],
                'retrieved' => implode(', ', $keys),
                'hit' => $hit ? 'YA' : 'TIDAK',
            ];

            if ($delayMicros > 0 && $index < $questions->count() - 1) {
                usleep($delayMicros);
            }
        }

        $this->table(['Pertanyaan', 'Konten Target', 'Top-K Terambil', 'Hit'], $rows);

        $hits = count(array_filter($rows, fn (array $row): bool => $row['hit'] === 'YA'));
        $total = count($rows);
        $hitRate = $total > 0 ? round($hits / $total * 100, 2) : 0.0;

        $this->info("Hit Rate@{$topK}: {$hits}/{$total} ({$hitRate}%)");
        $this->line('Rata-rata latensi retrieval: '.round(array_sum($latencies) / max(1, count($latencies)), 2).' ms');

        if ($limit > 0) {
            $this->warn('Mode uji cepat (--limit>0): hasil tidak disimpan sebagai artefak Bab 4.');

            return self::SUCCESS;
        }

        $outputPath = storage_path(self::OUTPUT_DIR."/chunk{$chunkSize}_overlap{$overlap}_topk{$topK}.json");
        File::ensureDirectoryExists(dirname($outputPath));
        File::put($outputPath, json_encode([
            'config' => ['chunk_size' => $chunkSize, 'chunk_overlap' => $overlap, 'top_k' => $topK],
            'run_at' => now()->toIso8601String(),
            'hit_rate' => $hitRate,
            'hits' => $hits,
            'total' => $total,
            'avg_retrieval_ms' => round(array_sum($latencies) / max(1, count($latencies)), 2),
            'rows' => $rows,
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));

        $this->info("Hasil disimpan: {$outputPath}");

        return self::SUCCESS;
    }

    /**
     * Collect every indexable record across the polymorphic content types.
     *
     * @return Collection<int, IndexableContent&Model>
     */
    private function allContents(): Collection
    {
        /** @var Collection<int, IndexableContent&Model> $contents */
        $contents = collect();

        foreach (ContentType::cases() as $type) {
            $class = $type->model();
            $contents = $contents->merge($class::query()->get());
        }

        return $contents;
    }
}
