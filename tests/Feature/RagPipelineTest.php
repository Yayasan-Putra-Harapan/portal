<?php

namespace Tests\Feature;

use App\Console\Commands\RagValidateDataset;
use App\ContentType;
use App\Jobs\DeleteContentVectorJob;
use App\Jobs\SyncContentVectorJob;
use App\Models\Announcement;
use App\Models\ContentVector;
use App\Models\News;
use App\Models\Program;
use App\Models\User;
use App\Services\Rag\EmbeddingService;
use App\Services\Rag\QdrantVectorService;
use App\Services\Rag\RagOrchestratorService;
use App\Services\Rag\TextChunkerService;
use App\Services\Rag\YayasanAssistantAgent;
use Database\Seeders\PortalContentSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Laravel\Ai\Embeddings;
use RuntimeException;
use Tests\TestCase;

class RagPipelineTest extends TestCase
{
    use RefreshDatabase;

    private function vectorResponse(array $hits): void
    {
        Http::fake([
            '*points/search*' => Http::response(['result' => $hits], 200),
            '*collections*' => Http::response(['result' => ['status' => 'green']], 200),
        ]);
    }

    private function hit(string $key, float $score): array
    {
        return [
            'id' => $key,
            'score' => $score,
            'payload' => ['deterministic_key' => $key, 'chunk_text' => 'konten '.$key],
        ];
    }

    public function test_evaluation_dataset_is_synchronised_with_the_knowledge_base(): void
    {
        $this->seed(PortalContentSeeder::class);

        $questions = json_decode(
            file_get_contents(base_path(RagValidateDataset::DATASET)),
            true,
        )['questions'];

        $result = RagValidateDataset::inspect($questions);

        $this->assertSame(24, $result['in_scope']);
        $this->assertSame(6, $result['out_scope']);
        $this->assertSame([], $result['issues'], 'Dataset tidak sinkron: '.implode('; ', $result['issues']));
    }

    public function test_validator_flags_a_ground_truth_missing_from_content(): void
    {
        Program::factory()->create([
            'slug' => 'program-paud',
            'title' => 'Program PAUD',
            'body' => '<p>Program PAUD melayani anak usia 4 sampai 6 tahun.</p>',
        ]);

        $result = RagValidateDataset::inspect([
            [
                'id' => 'Q01',
                'type' => 'in-scope',
                'expected_content' => 'program-paud',
                'ground_truth' => 'Program PAUD melayani anak usia 4 sampai 6 tahun.',
            ],
            [
                'id' => 'Q02',
                'type' => 'in-scope',
                'expected_content' => 'program-paud',
                'ground_truth' => 'Kalimat yang tidak ada di body.',
            ],
        ]);

        $this->assertCount(1, $result['issues']);
        $this->assertStringContainsString('Q02', $result['issues'][0]);
    }

    public function test_sync_job_upserts_vectors_and_records_telemetry(): void
    {
        Embeddings::fake();
        Http::fake([
            '*points?wait=true*' => Http::response(['status' => 'ok'], 200),
            '*points/delete*' => Http::response(['status' => 'ok'], 200),
            '*collections*' => Http::response([], 200),
        ]);

        $news = News::factory()->create([
            'title' => 'Konten Uji',
            'slug' => 'konten-uji',
            'body' => '<p>Visi yayasan adalah mencetak generasi berakhlak mulia.</p>',
            'is_published' => true,
        ]);

        (new SyncContentVectorJob($news->getMorphClass(), $news->id))->handle(
            app(TextChunkerService::class),
            app(EmbeddingService::class),
            app(QdrantVectorService::class),
        );

        $this->assertSame(1, ContentVector::query()->where('content_type', 'news')->where('content_id', $news->id)->count());
        $this->assertSame('indexed', $news->fresh()->indexing_status->value);
        $this->assertDatabaseHas('rag_telemetry_logs', ['operation_type' => 'indexing_create']);
    }

    public function test_delete_job_removes_collection_points(): void
    {
        Http::fake([
            '*points/delete*' => Http::response(['status' => 'ok'], 200),
        ]);

        (new DeleteContentVectorJob('news', 42))->handle(app(QdrantVectorService::class));

        Http::assertSent(fn ($request): bool => str_contains($request->url(), 'points/delete'));
        $this->assertDatabaseHas('rag_telemetry_logs', ['operation_type' => 'indexing_delete']);
    }

    public function test_sync_job_keeps_old_vectors_when_embedding_fails(): void
    {
        Http::fake();

        $news = News::factory()->create([
            'is_published' => true,
            'published_at' => now(),
            'indexing_status' => 'pending',
        ]);
        $old = ContentVector::factory()->for($news, 'content')->create([
            'deterministic_key' => "news_{$news->id}_chunk_0",
        ]);

        $this->mock(EmbeddingService::class, function ($mock): void {
            $mock->shouldReceive('embed')->once()->andThrow(new RuntimeException('Embedding API down.'));
        });

        $job = new SyncContentVectorJob($news->getMorphClass(), $news->id);

        try {
            $job->handle(
                app(TextChunkerService::class),
                app(EmbeddingService::class),
                app(QdrantVectorService::class),
            );
            $this->fail('Embedding failure should be rethrown.');
        } catch (RuntimeException $exception) {
            $this->assertSame('Embedding API down.', $exception->getMessage());
        }

        $this->assertDatabaseHas('content_vectors', ['id' => $old->id]);
        $this->assertSame('failed', $news->fresh()->indexing_status->value);
        Http::assertNotSent(fn ($request): bool => str_contains($request->url(), 'points?wait=true')
            || str_contains($request->url(), 'points/delete'));
    }

    public function test_sync_job_marks_content_failed_in_failed_hook(): void
    {
        $news = News::factory()->create(['indexing_status' => 'processing']);

        (new SyncContentVectorJob($news->getMorphClass(), $news->id))
            ->failed(new RuntimeException('Permanent queue failure.'));

        $this->assertSame('failed', $news->fresh()->indexing_status->value);
    }

    public function test_sync_job_payload_carries_schedule_and_expiry_timestamps(): void
    {
        $this->travelTo(Carbon::parse('2026-12-24 10:00:00'));

        Embeddings::fake();
        Http::fake([
            '*points?wait=true*' => Http::response(['status' => 'ok'], 200),
            '*points/delete*' => Http::response(['status' => 'ok'], 200),
            '*collections*' => Http::response(['result' => ['status' => 'green']], 200),
        ]);

        $future = News::factory()->create([
            'is_published' => true,
            'published_at' => now()->addDay(),
        ]);
        $expired = Announcement::factory()->create([
            'is_published' => true,
            'published_at' => now()->subDays(2),
            'expires_at' => now()->subDay(),
        ]);

        SyncContentVectorJob::dispatchSync($future->getMorphClass(), $future->id);
        SyncContentVectorJob::dispatchSync($expired->getMorphClass(), $expired->id);

        Http::assertSent(function ($request) use ($future): bool {
            if (! str_contains($request->url(), 'points?wait=true')) {
                return false;
            }

            foreach ($request->data()['points'] ?? [] as $point) {
                $payload = $point['payload'] ?? [];

                if (($payload['reference'] ?? null) === "news:{$future->id}") {
                    return ($payload['published_at_ts'] ?? null) === $future->published_at->timestamp
                        && ($payload['expires_at_ts'] ?? 0) > now()->timestamp;
                }
            }

            return false;
        });

        Http::assertSent(function ($request) use ($expired): bool {
            if (! str_contains($request->url(), 'points?wait=true')) {
                return false;
            }

            foreach ($request->data()['points'] ?? [] as $point) {
                $payload = $point['payload'] ?? [];

                if (($payload['reference'] ?? null) === "announcement:{$expired->id}") {
                    return ($payload['expires_at_ts'] ?? null) === $expired->expires_at->timestamp;
                }
            }

            return false;
        });
    }

    public function test_rag_retrieval_filters_scheduled_and_expired_content(): void
    {
        $this->travelTo(Carbon::parse('2026-12-24 12:00:00'));

        Http::fake([
            '*points/search*' => Http::response(['result' => []], 200),
        ]);
        Embeddings::fake();

        app(RagOrchestratorService::class)->retrieve('Kapan pendaftaran dibuka?');

        Http::assertSent(function ($request): bool {
            if (! str_contains($request->url(), 'points/search')) {
                return false;
            }

            $conditions = collect($request->data()['filter']['must'] ?? [])->keyBy('key');

            return ($conditions['is_published']['match']['value'] ?? null) === true
                && ($conditions['published_at_ts']['range']['lte'] ?? null) === now()->timestamp
                && ($conditions['expires_at_ts']['range']['gt'] ?? null) === now()->timestamp;
        });
    }

    public function test_relevant_hits_enforce_score_gate(): void
    {
        config(['rag.min_score' => 0.62, 'rag.min_margin' => 0, 'rag.similarity_threshold' => 0.45]);

        $orchestrator = app(RagOrchestratorService::class);

        $relevant = $orchestrator->relevantHits([
            $this->hit('a', 0.82),
            $this->hit('b', 0.66),
            $this->hit('c', 0.60),
        ]);
        $this->assertCount(3, $relevant);

        $outOfScope = $orchestrator->relevantHits([
            $this->hit('a', 0.58),
            $this->hit('b', 0.57),
            $this->hit('c', 0.56),
        ]);
        $this->assertSame([], $outOfScope);

        $low = $orchestrator->relevantHits([$this->hit('a', 0.50)]);
        $this->assertSame([], $low);
    }

    public function test_chat_answers_when_hits_are_relevant(): void
    {
        $this->vectorResponse([
            $this->hit('profile_2_chunk_0', 0.82),
            $this->hit('profile_1_chunk_0', 0.66),
            $this->hit('agenda_1_chunk_0', 0.60),
        ]);
        Embeddings::fake();
        YayasanAssistantAgent::fake(['Visi yayasan adalah mencetak generasi yang berakhlak mulia dan berprestasi.']);

        $this->postJson(route('chatbot.ask'), ['message' => 'Apa visi yayasan?'])
            ->assertOk()
            ->assertJson(['refused' => false])
            ->assertJsonPath('sources.0', 'profile_2_chunk_0');
    }

    public function test_admin_rag_page_is_protected_and_renders_for_admins(): void
    {
        $this->get(route('admin.rag.index'))->assertRedirect(route('login'));

        $admin = User::factory()->create(['role' => 'superadmin']);

        $this->actingAs($admin)
            ->get(route('admin.rag.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('admin/rag/index')
                ->has('summary')
                ->has('contents')
                ->has('config'));
    }

    public function test_reindex_record_queues_a_vector_sync(): void
    {
        Queue::fake();

        $admin = User::factory()->create(['role' => 'admin']);
        $news = News::factory()->create(['slug' => 'berita-uji']);

        $this->actingAs($admin)
            ->post(route('admin.rag.reindex.record', ['contentType' => 'news', 'record' => $news->id]))
            ->assertRedirect(route('admin.rag.index'));

        Queue::assertPushed(
            SyncContentVectorJob::class,
            fn (SyncContentVectorJob $job): bool => $job->contentType === 'news' && $job->contentId === $news->id,
        );
    }

    public function test_admin_reindex_all_queues_every_indexable_content(): void
    {
        Queue::fake();

        foreach (ContentType::cases() as $type) {
            $type->model()::factory()->count(2)->create();
        }

        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)->post(route('admin.rag.reindex'))->assertRedirect();

        Queue::assertPushed(SyncContentVectorJob::class, 2 * count(ContentType::cases()));
    }
}
