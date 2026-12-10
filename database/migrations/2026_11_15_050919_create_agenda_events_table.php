<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('agenda_events', function (Blueprint $table) {
            $table->id();
            $table->string('title', 255);
            $table->string('slug', 255)->unique();
            $table->string('excerpt', 500)->nullable();
            $table->string('unit', 100)->nullable();
            $table->longText('body');
            $table->timestamp('event_starts_at');
            $table->timestamp('event_ends_at')->nullable();
            $table->string('event_location', 255)->nullable();
            $table->boolean('is_published')->default(true);
            $table->timestamp('published_at')->nullable();
            $table->enum('indexing_status', ['pending', 'processing', 'indexed', 'failed'])->default('pending');
            $table->timestamp('last_indexed_at')->nullable();
            $table->timestamps();

            $table->index(['is_published', 'event_starts_at']);
            $table->index('indexing_status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('agenda_events');
    }
};
