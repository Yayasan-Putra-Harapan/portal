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
        Schema::create('foundation_profiles', function (Blueprint $table) {
            $table->id();
            $table->string('heading', 150);
            $table->json('intro_paragraphs');
            $table->text('vision');
            $table->json('missions');
            $table->json('values');
            $table->json('board_members');
            $table->text('facilities_intro')->nullable();
            $table->json('facilities');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('foundation_profiles');
    }
};
