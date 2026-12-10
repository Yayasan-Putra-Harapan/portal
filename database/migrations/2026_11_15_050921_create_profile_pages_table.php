<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('profile_pages', function (Blueprint $table) {
            $table->id();
            $table->string('title', 255);
            $table->string('slug', 255)->unique();
            $table->string('section', 100);
            $table->string('excerpt', 500)->nullable();
            $table->longText('body');
            $table->boolean('is_published')->default(true);
            $table->timestamp('published_at')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->enum('indexing_status', ['pending', 'processing', 'indexed', 'failed'])->default('pending');
            $table->timestamp('last_indexed_at')->nullable();
            $table->timestamps();

            $table->index(['is_published', 'section', 'sort_order']);
            $table->index('indexing_status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('profile_pages');
    }
};
