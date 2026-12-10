<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('rag_telemetry_logs', function (Blueprint $table) {
            $table->id();
            $table->enum('operation_type', ['indexing_create', 'indexing_update', 'indexing_delete', 'chat_query']);
            $table->string('reference_id')->nullable();
            $table->unsignedInteger('chunk_size_config');
            $table->unsignedInteger('top_k_config')->nullable();
            $table->float('preprocess_ms')->nullable();
            $table->float('embedding_ms')->nullable();
            $table->float('vector_db_ms')->nullable();
            $table->float('llm_generation_ms')->nullable();
            $table->float('total_latency_ms');
            $table->json('retrieved_keys')->nullable();
            $table->timestamp('created_at');

            $table->index('operation_type');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('rag_telemetry_logs');
    }
};
