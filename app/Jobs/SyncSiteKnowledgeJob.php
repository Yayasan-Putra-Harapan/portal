<?php

namespace App\Jobs;

use App\Services\Rag\EmbeddingService;
use App\Services\Rag\QdrantVectorService;
use App\Services\Rag\SiteKnowledgeService;
use Illuminate\Contracts\Queue\ShouldBeUniqueUntilProcessing;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Ramsey\Uuid\Uuid;
use RuntimeException;

/**
 * Index contact, education unit, and foundation profile data. Unique while
 * waiting, so saving eight units at once results in a single run.
 */
class SyncSiteKnowledgeJob implements ShouldBeUniqueUntilProcessing, ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $uniqueFor = 300;

    /** @var array<int, int> */
    public array $backoff = [10, 30, 60];

    public function handle(
        SiteKnowledgeService $knowledge,
        EmbeddingService $embedder,
        QdrantVectorService $qdrant,
    ): void {
        $documents = $knowledge->documents();
        $vectors = $embedder->embed(array_column($documents, 'text'));

        if (count($vectors) !== count($documents)) {
            throw new RuntimeException('Jumlah vektor embedding tidak cocok dengan jumlah dokumen situs.');
        }

        $qdrant->ensureCollectionExists();

        $type = SiteKnowledgeService::CONTENT_TYPE;
        $points = [];

        foreach ($documents as $index => $document) {
            $points[] = [
                'id' => Uuid::uuid5(Uuid::NAMESPACE_DNS, $document['key'])->toString(),
                'vector' => $vectors[$index],
                'payload' => [
                    'reference' => "{$type}:0",
                    'content_type' => $type,
                    'content_id' => 0,
                    'deterministic_key' => $document['key'],
                    'category' => $document['category'],
                    'title' => $document['title'],
                    'is_published' => true,
                    'published_at_ts' => 0,
                    'expires_at_ts' => QdrantVectorService::NEVER_EXPIRES,
                    'chunk_text' => $document['text'],
                ],
            ];
        }

        if (! $qdrant->upsertPoints($points)) {
            throw new RuntimeException('Upsert pengetahuan situs ke Qdrant gagal.');
        }

        if (! $qdrant->deleteReferencePointsExcept($type, 0, array_column($documents, 'key'))) {
            throw new RuntimeException('Gagal membersihkan pengetahuan situs lama di Qdrant.');
        }
    }
}
