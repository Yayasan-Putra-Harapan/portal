<?php

namespace App\Console\Commands;

use App\Models\RagTelemetryLog;
use App\Services\Rag\RagEvaluator;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\File;

#[Signature('rag:latency-report
    {--since= : Hanya telemetri sejak waktu ini (contoh: "2027-01-10 08:00")}')]
#[Description('Ekspor ringkasan latensi pengindeksan (termasuk antrean) & tanya jawab ke CSV — artefak Bab 4')]
class RagLatencyReport extends Command
{
    private const OUTPUT = 'app/rag_evaluation/laporan_latensi.csv';

    private const OPERATIONS = [
        'indexing_create' => 'Indeks baru',
        'indexing_update' => 'Indeks ulang',
        'indexing_delete' => 'Hapus vektor',
        'chat_query' => 'Tanya jawab',
    ];

    public function handle(RagEvaluator $evaluator): int
    {
        $since = $this->option('since');
        $rows = [];

        foreach (self::OPERATIONS as $operation => $label) {
            $logs = RagTelemetryLog::query()
                ->where('operation_type', $operation)
                ->when($since, fn ($query) => $query->where('created_at', '>=', Carbon::parse($since)))
                ->get();

            if ($logs->isEmpty()) {
                continue;
            }

            $total = $evaluator->latencyStats($logs->map(
                fn (RagTelemetryLog $log): float => (float) $log->queue_wait_ms + $log->total_latency_ms,
            )->all());

            $rows[] = [
                'operation' => $operation,
                'label' => $label,
                'n' => $logs->count(),
                'total_avg' => $total['avg'],
                'total_median' => $total['median'],
                'total_p95' => $total['p95'],
                'queue_wait_avg' => $this->avg($logs->pluck('queue_wait_ms')->all()),
                'embedding_avg' => $this->avg($logs->pluck('embedding_ms')->all()),
                'vector_db_avg' => $this->avg($logs->pluck('vector_db_ms')->all()),
                'llm_avg' => $this->avg($logs->pluck('llm_generation_ms')->all()),
                'preprocess_avg' => $this->avg($logs->pluck('preprocess_ms')->all()),
            ];
        }

        if ($rows === []) {
            $this->warn('Belum ada telemetri. Jalankan pengindeksan atau ajukan pertanyaan ke chatbot terlebih dahulu.');

            return self::SUCCESS;
        }

        $this->table(
            ['Operasi', 'n', 'Rata-rata', 'Median', 'p95', 'Antrean', 'Embed', 'VectorDB', 'LLM'],
            array_map(fn (array $r): array => [
                $r['label'],
                $r['n'],
                $r['total_avg'],
                $r['total_median'],
                $r['total_p95'],
                $r['queue_wait_avg'],
                $r['embedding_avg'],
                $r['vector_db_avg'],
                $r['llm_avg'],
            ], $rows),
        );

        $path = storage_path(self::OUTPUT);
        File::ensureDirectoryExists(dirname($path));

        $csv = "operation,label,n,total_avg_ms,total_median_ms,total_p95_ms,queue_wait_avg_ms,embedding_avg_ms,vector_db_avg_ms,llm_avg_ms,preprocess_avg_ms\n";

        foreach ($rows as $r) {
            $csv .= "{$r['operation']},{$r['label']},{$r['n']},{$r['total_avg']},{$r['total_median']},{$r['total_p95']},{$r['queue_wait_avg']},{$r['embedding_avg']},{$r['vector_db_avg']},{$r['llm_avg']},{$r['preprocess_avg']}\n";
        }

        File::put($path, $csv);

        $this->info("Laporan latensi disimpan: {$path}");

        return self::SUCCESS;
    }

    /**
     * @param  array<int, mixed>  $values
     */
    private function avg(array $values): float
    {
        $numbers = array_values(array_filter(array_map(
            fn ($value): ?float => $value === null ? null : (float) $value,
            $values,
        ), fn (?float $value): bool => $value !== null));

        return $numbers === [] ? 0.0 : round(array_sum($numbers) / count($numbers), 2);
    }
}
