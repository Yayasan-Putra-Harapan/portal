<?php

use App\Models\ChatQuestion;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Keep the local knowledge base in sync with the Humas public API so the RAG
// chatbot answers from current content without stopping the web service.
Schedule::command('humas:sync')->everyFiveMinutes()->withoutOverlapping();

// Visitor questions are only kept for rag.question_retention_days.
Schedule::command('model:prune', ['--model' => [ChatQuestion::class]])->daily();
