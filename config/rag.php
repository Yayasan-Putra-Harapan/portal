<?php

return [
    'chunk_size' => env('RAG_CHUNK_SIZE', 500),
    'chunk_overlap' => env('RAG_CHUNK_OVERLAP', 50),
    'top_k' => env('RAG_TOP_K', 3),
    'similarity_threshold' => env('RAG_SIMILARITY_THRESHOLD', 0.45),
    'min_score' => env('RAG_MIN_SCORE', 0.62),
    'min_margin' => env('RAG_MIN_MARGIN', 0.0),
    'qdrant' => [
        'host' => env('QDRANT_HOST', 'http://localhost:6333'),
        'api_key' => env('QDRANT_API_KEY', ''),
        'collection' => env('QDRANT_COLLECTION', 'yayasan_knowledge_base'),
        'dimension' => (int) env('QDRANT_VECTOR_DIMENSION', 768),
    ],
];
