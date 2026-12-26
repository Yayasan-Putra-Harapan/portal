<?php

namespace Tests\Feature;

use App\Jobs\SyncContentVectorJob;
use App\Models\Faq;
use App\Models\RagTelemetryLog;
use App\Services\Rag\RagEvaluator;
use App\Services\Rag\RagOrchestratorService;
use App\Services\Rag\YayasanAssistantAgent;
use Closure;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Sleep;
use Laravel\Ai\Embeddings;
use Tests\TestCase;

class RagExperimentCommandsTest extends TestCase
{
    use RefreshDatabase;

    private string $outputDir;

    private string $originalStoragePath;

    private string $tempStorage;

    protected function setUp(): void
    {
        parent::setUp();

        // Point the storage disk at a throwaway directory so the commands write
        // their artefacts here instead of clobbering the real storage/app/rag_evaluation.
        $this->originalStoragePath = $this->app->storagePath();
        $this->tempStorage = sys_get_temp_dir().'/rag-test-'.uniqid();
        File::ensureDirectoryExists($this->tempStorage.'/app/rag_evaluation');
        $this->app->useStoragePath($this->tempStorage);

        $this->outputDir = storage_path('app/rag_evaluation');
    }

    protected function tearDown(): void
    {
        $this->app->useStoragePath($this->originalStoragePath);
        File::deleteDirectory($this->tempStorage);

        parent::tearDown();
    }

    public function test_latency_stats_compute_average_median_and_p95(): void
    {
        $stats = app(RagEvaluator::class)->latencyStats([10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);

        $this->assertSame(55.0, $stats['avg']);
        $this->assertSame(55.0, $stats['median']);
        $this->assertSame(100.0, $stats['p95']);
    }

    public function test_latency_stats_handle_even_count_and_empty_input(): void
    {
        $even = app(RagEvaluator::class)->latencyStats([10, 20, 30, 40]);
        $this->assertSame(25.0, $even['median']);

        $empty = app(RagEvaluator::class)->latencyStats([]);
        $this->assertSame(['avg' => 0.0, 'median' => 0.0, 'p95' => 0.0], $empty);
    }

    public function test_latency_report_command_writes_csv_from_telemetry(): void
    {
        RagTelemetryLog::create([
            'operation_type' => 'chat_query',
            'reference_id' => null,
            'chunk_size_config' => 500,
            'top_k_config' => 3,
            'embedding_ms' => 120.5,
            'vector_db_ms' => 30.0,
            'llm_generation_ms' => 800.0,
            'total_latency_ms' => 950.5,
            'retrieved_keys' => ['profile_1_chunk_0'],
        ]);

        $this->artisan('rag:latency-report')->assertSuccessful();

        $path = $this->outputDir.'/laporan_latensi.csv';
        $this->assertFileExists($path);

        $csv = File::get($path);
        $this->assertStringContainsString('operation,label,n', $csv);
        $this->assertStringContainsString('chat_query,Tanya jawab,1', $csv);
        $this->assertStringContainsString('950.5', $csv);
    }

    public function test_latency_report_adds_queue_wait_and_respects_since(): void
    {
        RagTelemetryLog::factory()->create(['operation_type' => 'indexing_create', 'queue_wait_ms' => 9000, 'total_latency_ms' => 1000, 'created_at' => now()->subDays(2)]);
        RagTelemetryLog::factory()->create(['operation_type' => 'indexing_create', 'queue_wait_ms' => 400, 'total_latency_ms' => 600]);

        $this->artisan('rag:latency-report', ['--since' => now()->subDay()->toDateTimeString()])->assertSuccessful();

        $this->assertStringContainsString(
            'indexing_create,Indeks baru,1,1000,1000,1000,400',
            File::get($this->outputDir.'/laporan_latensi.csv'),
        );
    }

    public function test_index_job_records_the_time_spent_in_the_queue(): void
    {
        $this->fakeRetrievalForAnswering();
        $faq = Faq::factory()->create();
        $job = new SyncContentVectorJob($faq->getMorphClass(), $faq->getKey());
        $job->requestedAt = microtime(true) - 5;

        dispatch_sync($job);

        $this->assertGreaterThanOrEqual(5000, RagTelemetryLog::query()->sole()->queue_wait_ms);
    }

    public function test_freshness_e2e_command_verifies_create_update_delete(): void
    {
        $this->fakeSearchFromStoredFaqs();

        $this->artisan('rag:freshness-e2e', ['--iterations' => 2, '--timeout' => 1])
            ->expectsOutputToContain('6/6 (100%)')
            ->assertSuccessful();

        $csv = File::get($this->outputDir.'/uji_kesegaran_e2e.csv');
        $this->assertStringContainsString('create,1', $csv);
        $this->assertStringContainsString('update,2', $csv);
        $this->assertStringContainsString('delete,2', $csv);
        $this->assertSame(0, Faq::query()->count());
    }

    public function test_freshness_e2e_command_fails_changes_that_never_become_searchable(): void
    {
        $this->fakeRetrievalForAnswering();
        Sleep::fake();

        $this->artisan('rag:freshness-e2e', ['--iterations' => 1, '--timeout' => 1])
            ->expectsOutputToContain('Pastikan pekerja antrean')
            ->assertSuccessful();

        $this->assertMatchesRegularExpression('/^create,1,[^,]+,,0,0,/m', File::get($this->outputDir.'/uji_kesegaran_e2e.csv'));
        $this->assertSame(0, Faq::query()->count());
    }

    public function test_watch_freshness_command_records_a_manual_deletion(): void
    {
        $faq = Faq::factory()->create(['title' => 'Biaya panahan', 'body' => '<p>Biaya panahan adalah Rp91.000.</p>']);
        $searches = 0;
        $this->fakeSearchFromStoredFaqs(function () use ($faq, &$searches): void {
            if (++$searches === 2) {
                $faq->delete();
            }
        });

        $this->artisan('rag:watch-freshness', [
            'source' => 'humas', 'operation' => 'delete', 'question' => 'Berapa biaya panahan?', 'text' => '91.000', '--timeout' => 2,
        ])->expectsQuestion('Siapkan perubahan, lalu tekan Enter bersamaan dengan tombol simpan/terbitkan/hapus', '')
            ->assertSuccessful();

        $this->assertMatchesRegularExpression('/,humas,delete,[\d.]+,1,/', File::get($this->outputDir.'/uji_kesegaran_manual.csv'));
    }

    public function test_watch_freshness_command_rejects_text_that_is_already_searchable(): void
    {
        $this->fakeRetrievalForAnswering();

        $this->artisan('rag:watch-freshness', [
            'source' => 'dashboard', 'operation' => 'create', 'question' => 'Berapa biaya?', 'text' => 'Rp88.000',
        ])->assertFailed();

        $this->assertFileDoesNotExist($this->outputDir.'/uji_kesegaran_manual.csv');
    }

    public function test_refusal_command_reports_the_share_of_refused_out_of_scope_questions(): void
    {
        $this->fakeRetrievalForAnswering();
        YayasanAssistantAgent::fake(fn (string $prompt): string => str_contains($prompt, 'gaji')
            ? 'Gaji guru baru adalah Rp3.000.000.'
            : RagOrchestratorService::REFUSAL);

        $this->artisan('rag:refusal', ['--delay' => 0])->assertSuccessful();

        $report = json_decode(File::get($this->outputDir.'/tingkat_penolakan.json'), true);
        $this->assertEquals(83.33, $report['refusal_rate']);
        $this->assertCount(6, $report['rows']);
    }

    public function test_evaluate_command_saves_answers_for_a_single_configuration(): void
    {
        $this->fakeRetrievalForAnswering();
        config(['rag.llm_providers' => ['groq', 'gemini']]);

        $this->artisan('rag:evaluate', ['--skip-index' => true, '--delay' => 0, '--top-k' => 5, '--with-answers' => true])->assertSuccessful();

        $this->assertCount(24, json_decode(File::get($this->outputDir.'/jawaban_chunk500_topk5.json'), true));
        $this->assertCount(6, json_decode(File::get($this->outputDir.'/penolakan_chunk500_topk5.json'), true));
        $this->assertSame(['groq', 'gemini'], config('rag.llm_providers'));
    }

    public function test_hit_rate_requires_every_passage_in_the_retrieved_chunks(): void
    {
        $this->fakeRetrievalForAnswering();
        $question = fn (string $id, string ...$passages): array => [
            'id' => $id,
            'question' => "Pertanyaan {$id}",
            'evidence' => array_map(fn (string $text): array => ['content' => 'konten', 'text' => $text], $passages),
        ];

        $metrics = app(RagEvaluator::class)->hitRate(collect([
            $question('Q01', 'biaya ekstrakurikuler', 'Kegiatan lain lagi'),
            $question('Q02', 'biaya ekstrakurikuler', 'tidak terambil'),
        ]));

        $this->assertEquals(50.0, $metrics['hit_rate']);
        $this->assertSame(['2/2', '1/2'], array_column($metrics['rows'], 'evidence_found'));
    }

    public function test_experiment_command_runs_matrix_and_writes_artifacts(): void
    {
        $this->fakeRetrievalForAnswering();

        $this->artisan('rag:experiment', ['--topk-only' => true, '--with-answers' => true])->assertSuccessful();

        $this->assertFileExists($this->outputDir.'/eksperimen_chunk_topk.json');
        $this->assertFileExists($this->outputDir.'/eksperimen_chunk_topk.csv');

        $report = json_decode(File::get($this->outputDir.'/eksperimen_chunk_topk.json'), true);
        $this->assertArrayHasKey('results', $report);
        $this->assertCount(2, $report['results']);
        $this->assertEquals(0.0, $report['results'][0]['refusal_rate']);
        $this->assertCount(24, json_decode(File::get($this->outputDir.'/jawaban_chunk500_topk5.json'), true));

        $csv = File::get($this->outputDir.'/eksperimen_chunk_topk.csv');
        $this->assertStringContainsString('chunk_size,overlap,top_k,hit_rate', $csv);
    }

    /**
     * Search returns the FAQs currently in the database, and the model repeats
     * them, so the freshness commands see real create/update/delete effects.
     */
    private function fakeSearchFromStoredFaqs(?Closure $beforeSearch = null): void
    {
        Embeddings::fake();
        YayasanAssistantAgent::fake(fn (): string => Faq::query()->pluck('body')->implode(' ') ?: RagOrchestratorService::REFUSAL);
        Http::fake([
            '*points/search*' => function () use ($beforeSearch) {
                if ($beforeSearch !== null) {
                    $beforeSearch();
                }

                return Http::response(['result' => Faq::query()->get()->map(fn (Faq $faq): array => [
                    'id' => (string) $faq->id,
                    'score' => 0.85,
                    'payload' => ['deterministic_key' => "faq_{$faq->id}_chunk_0", 'chunk_text' => $faq->body],
                ])->all()]);
            },
            '*points/delete*' => Http::response(['status' => 'ok']),
            '*points?wait=true*' => Http::response(['status' => 'ok']),
            '*collections*' => Http::response(['result' => ['status' => 'green']]),
        ]);
    }

    /**
     * Make retrieval + generation return a relevant, answerable context so the
     * freshness command can assert on the chatbot answer.
     */
    private function fakeRetrievalForAnswering(): void
    {
        Embeddings::fake();
        YayasanAssistantAgent::fake(['Biaya kegiatan ekstrakurikuler adalah Rp88.000.']);
        Http::fake([
            '*points/search*' => Http::response(['result' => [
                [
                    'id' => 'a',
                    'score' => 0.85,
                    'payload' => ['deterministic_key' => 'news_1_chunk_0', 'chunk_text' => 'Biaya ekstrakurikuler Rp88.000.'],
                ],
                [
                    'id' => 'b',
                    'score' => 0.60,
                    'payload' => ['deterministic_key' => 'news_2_chunk_0', 'chunk_text' => 'Kegiatan lain.'],
                ],
                [
                    'id' => 'c',
                    'score' => 0.50,
                    'payload' => ['deterministic_key' => 'news_3_chunk_0', 'chunk_text' => 'Kegiatan lain lagi.'],
                ],
            ]], 200),
            '*points/delete*' => Http::response(['status' => 'ok'], 200),
            '*points?wait=true*' => Http::response(['status' => 'ok'], 200),
            '*collections*' => Http::response(['result' => ['status' => 'green']], 200),
        ]);
    }
}
