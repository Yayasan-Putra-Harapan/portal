<?php

namespace App\Console\Commands;

use App\ContentType;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;

#[Signature('rag:validate-dataset
    {--strict : Gagal (exit code 1) bila ada temuan}')]
#[Description('Pastikan setiap pertanyaan in-scope menunjuk slug yang ada dan ground truth muncul di body konten')]
class RagValidateDataset extends Command
{
    public const DATASET = 'tests/rag_evaluation/evaluation_questions.json';

    public function handle(): int
    {
        $path = base_path(self::DATASET);

        if (! File::exists($path)) {
            $this->error("Dataset tidak ditemukan: {$path}");

            return self::FAILURE;
        }

        $questions = json_decode(File::get($path), true)['questions'] ?? [];

        ['issues' => $issues, 'in_scope' => $inScope, 'out_scope' => $outOfScope] = self::inspect($questions);

        $this->line("Pertanyaan in-scope: {$inScope}");
        $this->line("Pertanyaan out-of-scope: {$outOfScope}");

        if ($issues === []) {
            $this->info('Dataset valid: semua slug dan ground truth sinkron dengan basis data.');

            return self::SUCCESS;
        }

        $this->warn(count($issues).' temuan:');

        foreach ($issues as $issue) {
            $this->line("  - {$issue}");
        }

        return $this->option('strict') ? self::FAILURE : self::SUCCESS;
    }

    /**
     * Validate every in-scope question against the current knowledge base.
     *
     * @param  array<int, array<string, mixed>>  $questions
     * @return array{issues: array<int, string>, in_scope: int, out_scope: int}
     */
    public static function inspect(array $questions): array
    {
        $bodies = self::contentBodies();
        $issues = [];
        $inScope = 0;
        $outOfScope = 0;
        $ids = [];

        foreach ($questions as $question) {
            $id = (string) ($question['id'] ?? '?');

            if (isset($ids[$id])) {
                $issues[] = "{$id}: id duplikat";
            }

            $ids[$id] = true;

            if (($question['type'] ?? '') === 'out-of-scope') {
                $outOfScope++;

                continue;
            }

            $inScope++;
            $slug = (string) ($question['expected_content'] ?? '');
            $groundTruth = trim((string) ($question['ground_truth'] ?? ''));

            if (! isset($bodies[$slug])) {
                $issues[] = "{$id}: slug tidak ada di basis data ({$slug})";

                continue;
            }

            if ($groundTruth === '' || mb_stripos($bodies[$slug], $groundTruth) === false) {
                $issues[] = "{$id}: ground truth tidak ditemukan pada body `{$slug}`";
            }
        }

        return ['issues' => $issues, 'in_scope' => $inScope, 'out_scope' => $outOfScope];
    }

    /**
     * Plain-text body of every indexable record, keyed by slug.
     *
     * @return array<string, string>
     */
    private static function contentBodies(): array
    {
        $bodies = [];

        foreach (ContentType::cases() as $type) {
            $class = $type->model();

            foreach ($class::query()->get() as $record) {
                $bodies[(string) $record->getAttribute('slug')] = strip_tags($record->ragBody());
            }
        }

        return $bodies;
    }
}
