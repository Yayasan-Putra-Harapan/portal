<?php

namespace Tests\Feature;

use App\IndexingStatus;
use App\Jobs\DeleteContentVectorJob;
use App\Jobs\SyncContentVectorJob;
use App\Models\AgendaEvent;
use App\Models\Announcement;
use App\Models\ContentVector;
use App\Models\News;
use App\Models\ProfilePage;
use App\Models\Program;
use App\Models\RagTelemetryLog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Ai\Embeddings;
use Tests\TestCase;

class ContentModelTest extends TestCase
{
    use RefreshDatabase;

    public function test_every_editorial_model_persists_and_indexes_polymorphically(): void
    {
        $news = News::factory()->create();
        $announcement = Announcement::factory()->create();
        $agenda = AgendaEvent::factory()->create();
        $program = Program::factory()->create();
        $profile = ProfilePage::factory()->create();

        $vector = ContentVector::factory()->for($news, 'content')->create();

        $this->assertSame(IndexingStatus::Pending, $news->indexing_status);
        $this->assertCount(1, $news->contentVectors);
        $this->assertTrue($vector->content->is($news));

        foreach ([$announcement, $agenda, $program, $profile] as $model) {
            $this->assertSame((new $model)->getMorphClass(), $model->getMorphClass());
            $this->assertNotEmpty($model->ragCategory());
        }
    }

    public function test_rag_telemetry_log_factory_persists(): void
    {
        $telemetry = RagTelemetryLog::factory()->create(['operation_type' => 'chat_query']);

        $this->assertSame('chat_query', $telemetry->operation_type);
    }

    public function test_sync_job_chunks_embeds_and_maps_the_news(): void
    {
        Http::fake();
        Embeddings::fake();

        $news = News::factory()->create([
            'body' => implode(' ', array_map(fn (int $i): string => "kata{$i}", range(1, 1200))),
        ]);

        SyncContentVectorJob::dispatchSync($news->getMorphClass(), $news->id);

        $news->refresh();

        $this->assertSame(IndexingStatus::Indexed, $news->indexing_status);
        $this->assertGreaterThan(0, $news->contentVectors()->count());
        $this->assertSame(
            "news_{$news->id}_chunk_0",
            $news->contentVectors()->orderBy('chunk_index')->value('deterministic_key'),
        );

        $telemetry = RagTelemetryLog::query()->sole();

        $this->assertSame('indexing_create', $telemetry->operation_type);
        $this->assertSame("news:{$news->id}", $telemetry->reference_id);
        Http::assertSent(fn ($request): bool => str_contains($request->url(), '/points?wait=true'));
    }

    public function test_delete_job_uses_reference_and_records_telemetry(): void
    {
        Http::fake();

        DeleteContentVectorJob::dispatchSync('news', 42);

        $telemetry = RagTelemetryLog::query()->sole();

        $this->assertSame('indexing_delete', $telemetry->operation_type);
        $this->assertSame('news:42', $telemetry->reference_id);
    }
}
