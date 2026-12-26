<?php

return [
    'chunk_size' => env('RAG_CHUNK_SIZE', 500),
    'chunk_overlap' => env('RAG_CHUNK_OVERLAP', 50),
    'top_k' => env('RAG_TOP_K', 3),
    'similarity_threshold' => env('RAG_SIMILARITY_THRESHOLD', 0.45),
    'min_score' => env('RAG_MIN_SCORE', 0.64),
    'min_margin' => env('RAG_MIN_MARGIN', 0.0),
    'reasoning_effort' => env('RAG_REASONING_EFFORT', 'low'),
    // Tried in order; the next provider takes over on rate limits or outages.
    'llm_providers' => array_values(array_filter(explode(',', (string) env('RAG_LLM_PROVIDERS', 'groq,gemini')))),
    // Seconds to reuse an identical answer. Set to 0 when measuring LLM latency.
    'answer_cache_ttl' => (int) env('RAG_ANSWER_CACHE_TTL', 86400),
    // Reuse question vectors. Turned off by the evaluation so every configuration
    // is timed with a real embedding call.
    'question_embedding_cache' => (bool) env('RAG_QUESTION_EMBEDDING_CACHE', true),
    // Only true in the isolated evaluation environment (sample content allowed).
    'evaluation' => (bool) env('RAG_EVALUATION', false),
    // Visitor questions older than this are deleted automatically.
    'question_retention_days' => (int) env('RAG_QUESTION_RETENTION_DAYS', 90),
    'qdrant' => [
        'host' => env('QDRANT_HOST', 'http://localhost:6333'),
        'api_key' => env('QDRANT_API_KEY', ''),
        'collection' => env('QDRANT_COLLECTION', 'yayasan_knowledge_base'),
        'dimension' => (int) env('QDRANT_VECTOR_DIMENSION', 768),
    ],
];
