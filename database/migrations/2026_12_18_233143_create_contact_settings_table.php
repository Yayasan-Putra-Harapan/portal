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
        Schema::create('contact_settings', function (Blueprint $table) {
            $table->id();
            $table->string('office', 255);
            $table->string('phone', 100);
            $table->string('ppdb_phone', 100);
            $table->string('email', 150);
            $table->string('hours', 150);
            $table->string('region', 150);
            $table->string('map_query', 255);
            $table->string('map_note', 255)->nullable();
            $table->string('ppdb_url', 255);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('contact_settings');
    }
};
