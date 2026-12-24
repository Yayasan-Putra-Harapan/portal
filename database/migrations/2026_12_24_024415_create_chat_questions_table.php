<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('chat_questions', function (Blueprint $table) {
            $table->id();
            $table->uuid('token')->unique();
            $table->string('question', 500);
            $table->char('question_hash', 64)->index();
            $table->text('answer')->nullable();
            $table->boolean('is_answered');
            $table->tinyInteger('rating')->nullable();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamp('created_at')->nullable()->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('chat_questions');
    }
};
