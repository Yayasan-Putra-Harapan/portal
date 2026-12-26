<?php

namespace App\Console\Commands;

use App\ContentType;
use App\Services\Rag\RagEvaluator;
use App\Services\Rag\SiteKnowledgeService;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;

#[Signature('rag:validate-dataset
    {--strict : Gagal (exit code 1) bila ada temuan}')]
#[Description('Pastikan setiap pertanyaan in-scope memiliki kutipan bukti yang ada di basis pengetahuan dan tercakup pada ground truth')]
class RagValidateDataset extends Command
{
    public const DATASET = 'tests/rag_evaluation/evaluation_questions.json';

    /** Passages must fit in the smallest chunk overlap (30 tokens). */
    private const MAX_PASSAGE_WORDS = 20;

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
            $this->info('Dataset valid: semua kutipan dan ground truth sinkron dengan basis data.');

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
            $groundTruth = (string) ($question['ground_truth'] ?? '');
            $evidence = $question['evidence'] ?? [];

            if ($evidence === []) {
                $issues[] = "{$id}: belum memiliki kutipan bukti";
            }

            foreach ($evidence as ['content' => $slug, 'text' => $passage]) {
                if (! isset($bodies[$slug])) {
                    $issues[] = "{$id}: konten tidak ada di basis data ({$slug})";

                    continue;
                }

                if (! RagEvaluator::containsPassage($bodies[$slug], $passage)) {
                    $issues[] = "{$id}: kutipan tidak ditemukan pada `{$slug}`";
                }

                if (str_word_count($passage) > self::MAX_PASSAGE_WORDS) {
                    $issues[] = "{$id}: kutipan lebih dari ".self::MAX_PASSAGE_WORDS.' kata sehingga dapat terpotong batas chunk';
                }

                if (! RagEvaluator::containsPassage($groundTruth, $passage)) {
                    $issues[] = "{$id}: ground truth belum mencakup kutipan pada `{$slug}`";
                }
            }
        }

        return ['issues' => $issues, 'in_scope' => $inScope, 'out_scope' => $outOfScope];
    }

    /**
     * Plain-text body of every indexable record and site document, keyed by slug
     * or document key.
     *
     * @return array<string, string>
     */
    private static function contentBodies(): array
    {
        $bodies = [];

        foreach (ContentType::cases() as $type) {
            $class = $type->model();

            foreach ($class::query()->get() as $record) {
                $bodies[(string) $record->getAttribute('slug')] = html_entity_decode(strip_tags($record->ragBody()), ENT_QUOTES | ENT_HTML5, 'UTF-8');
            }
        }

        foreach (app(SiteKnowledgeService::class)->documents() as $document) {
            $bodies[$document['key']] = $document['text'];
        }

        return $bodies;
    }
}
