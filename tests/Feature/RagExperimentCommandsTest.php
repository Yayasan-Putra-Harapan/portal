<?php

namespace Tests\Feature;

use App\Models\News;
use App\Models\RagTelemetryLog;
use App\Services\Rag\RagEvaluator;
use App\Services\Rag\YayasanAssistantAgent;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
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

    public function test_freshness_e2e_command_verifies_create_update_delete(): void
    {
        $this->fakeRetrievalForAnswering();

        $this->artisan('rag:freshness-e2e', ['--iterations' => 1])->assertSuccessful();

        $path = $this->outputDir.'/uji_kesegaran_e2e.csv';
        $this->assertFileExists($path);

        $csv = File::get($path);
        $this->assertStringContainsString('create,1', $csv);
        $this->assertStringContainsString('update,1', $csv);
        $this->assertStringContainsString('delete,1', $csv);

        // Freshness records were removed again by the delete pass.
        $this->assertSame(0, News::query()->where('slug', 'like', 'uji-fresh-%')->count());
    }

    public function test_experiment_command_runs_matrix_and_writes_artifacts(): void
    {
        $this->fakeRetrievalForAnswering();

        $this->artisan('rag:experiment', ['--topk-only' => true])->assertSuccessful();

        $this->assertFileExists($this->outputDir.'/eksperimen_chunk_topk.json');
        $this->assertFileExists($this->outputDir.'/eksperimen_chunk_topk.csv');

        $report = json_decode(File::get($this->outputDir.'/eksperimen_chunk_topk.json'), true);
        $this->assertArrayHasKey('results', $report);
        $this->assertCount(2, $report['results']);

        $csv = File::get($this->outputDir.'/eksperimen_chunk_topk.csv');
        $this->assertStringContainsString('chunk_size,overlap,top_k,hit_rate', $csv);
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
