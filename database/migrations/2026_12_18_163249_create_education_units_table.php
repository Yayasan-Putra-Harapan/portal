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
        Schema::create('education_units', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 100)->unique();
            $table->string('level', 50);
            $table->string('name', 150);
            $table->string('ages', 100);
            $table->string('tagline', 200);
            $table->text('description');
            $table->json('programs');
            $table->string('address', 255)->nullable();
            $table->string('phone', 100)->nullable();
            $table->string('email', 150)->nullable();
            $table->string('website', 255)->nullable();
            $table->string('photo_path', 255)->nullable();
            $table->string('photo_alt', 255)->nullable();
            $table->string('caption', 255)->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->index('sort_order');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('education_units');
    }
};
