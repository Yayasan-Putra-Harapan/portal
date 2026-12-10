<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('content_vectors', function (Blueprint $table) {
            $table->id();
            $table->string('content_type', 40);
            $table->unsignedBigInteger('content_id');
            $table->string('deterministic_key', 120)->unique();
            $table->uuid('qdrant_point_id');
            $table->unsignedInteger('chunk_index');
            $table->text('chunk_text');
            $table->unsignedInteger('token_count');
            $table->timestamps();

            $table->index(['content_type', 'content_id', 'chunk_index']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('content_vectors');
    }
};
