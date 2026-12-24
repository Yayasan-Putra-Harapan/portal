<?php

namespace App\Services\Rag;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;

class QdrantVectorService
{
    /** 9999-12-31 23:59:59 UTC, stored for content without an expiry date. */
    public const NEVER_EXPIRES = 253402300799;

    protected string $baseUrl;

    protected string $collection;

    protected ?string $apiKey;

    public function __construct()
    {
        $this->baseUrl = rtrim((string) config('rag.qdrant.host'), '/');
        $this->collection = (string) config('rag.qdrant.collection');
        $this->apiKey = config('rag.qdrant.api_key');
    }

    protected function client(int $timeoutSeconds = 15): PendingRequest
    {
        $request = Http::timeout($timeoutSeconds);

        if (! empty($this->apiKey)) {
            $request->withHeaders(['api-key' => $this->apiKey]);
        }

        return $request;
    }

    /**
     * Create the collection with Cosine distance when it does not exist yet.
     */
    public function ensureCollectionExists(?int $dimension = null): void
    {
        $check = $this->client()->get("{$this->baseUrl}/collections/{$this->collection}");

        if ($check->notFound()) {
            $this->client()->put("{$this->baseUrl}/collections/{$this->collection}", [
                'vectors' => [
                    'size' => $dimension ?? (int) config('rag.qdrant.dimension'),
                    'distance' => 'Cosine',
                ],
            ]);
        }
    }

    /**
     * Upsert a batch of vector points.
     *
     * @param  array<int, array<string, mixed>>  $points
     */
    public function upsertPoints(array $points): bool
    {
        return $this->client()
            ->put("{$this->baseUrl}/collections/{$this->collection}/points?wait=true", ['points' => $points])
            ->successful();
    }

    /**
     * Delete the whole collection (used by full re-index to drop stale points).
     */
    public function deleteCollection(): bool
    {
        return $this->client()
            ->delete("{$this->baseUrl}/collections/{$this->collection}")
            ->successful();
    }

    /**
     * Health and size snapshot for the admin dashboard.
     *
     * @return array{available: bool, status?: string, points?: int, dimension?: int, error?: string}
     */
    public function collectionInfo(int $timeoutSeconds = 15): array
    {
        $response = $this->client($timeoutSeconds)->get("{$this->baseUrl}/collections/{$this->collection}");

        if ($response->notFound()) {
            return ['available' => false, 'error' => 'Koleksi belum dibuat.'];
        }

        if ($response->failed()) {
            return ['available' => false, 'error' => "Qdrant menolak permintaan ({$response->status()})."];
        }

        $result = $response->json('result') ?? [];

        return [
            'available' => true,
            'status' => $result['status'] ?? 'unknown',
            'points' => (int) ($result['points_count'] ?? 0),
            'dimension' => (int) ($result['config']['params']['vectors']['size'] ?? 0),
        ];
    }

    /**
     * Delete every vector belonging to the given content reference (avoids orphans).
     */
    public function deleteByReference(string $contentType, int $contentId): bool
    {
        return $this->client()
            ->post("{$this->baseUrl}/collections/{$this->collection}/points/delete?wait=true", [
                'filter' => [
                    'must' => [
                        [
                            'key' => 'reference',
                            'match' => ['value' => "{$contentType}:{$contentId}"],
                        ],
                    ],
                ],
            ])
            ->successful();
    }

    /**
     * Delete points of a reference that are not part of the current chunk set.
     *
     * @param  list<string>  $keepKeys  deterministic_key values to keep
     */
    public function deleteReferencePointsExcept(string $contentType, int $contentId, array $keepKeys): bool
    {
        if ($keepKeys === []) {
            return $this->deleteByReference($contentType, $contentId);
        }

        return $this->client()
            ->post("{$this->baseUrl}/collections/{$this->collection}/points/delete?wait=true", [
                'filter' => [
                    'must' => [
                        [
                            'key' => 'reference',
                            'match' => ['value' => "{$contentType}:{$contentId}"],
                        ],
                    ],
                    'must_not' => [
                        [
                            'key' => 'deterministic_key',
                            'match' => ['any' => $keepKeys],
                        ],
                    ],
                ],
            ])
            ->successful();
    }

    /**
     * Search the closest chunks by cosine similarity.
     *
     * @param  array<int, float>  $queryVector
     * @param  array<int, array<string, mixed>>  $filter  Qdrant "must" conditions.
     * @return array<int, array<string, mixed>>
     */
    public function searchTopK(array $queryVector, ?int $topK = null, array $filter = []): array
    {
        $body = [
            'vector' => $queryVector,
            'limit' => $topK ?? (int) config('rag.top_k'),
            'with_payload' => true,
        ];

        if ($filter !== []) {
            $body['filter'] = ['must' => $filter];
        }

        $response = $this->client()
            ->post("{$this->baseUrl}/collections/{$this->collection}/points/search", $body)
            ->throw();

        return $response->json('result') ?? [];
    }
}
