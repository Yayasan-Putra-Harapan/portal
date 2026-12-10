<?php

namespace App\Services\Rag;

use Laravel\Ai\Embeddings;

class EmbeddingService
{
    /**
     * Generate embedding vectors for the given texts.
     *
     * @param  array<int, string>  $texts
     * @return array<int, array<float>>
     */
    public function embed(array $texts): array
    {
        return Embeddings::for($texts)
            ->dimensions((int) config('rag.qdrant.dimension'))
            ->generate()
            ->embeddings;
    }
}
