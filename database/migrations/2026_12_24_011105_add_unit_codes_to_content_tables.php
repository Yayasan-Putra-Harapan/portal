<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('news', function (Blueprint $table) {
            $table->json('unit_codes')->nullable();
        });

        Schema::table('announcements', function (Blueprint $table) {
            $table->json('unit_codes')->nullable();
        });

        Schema::table('agenda_events', function (Blueprint $table) {
            $table->json('unit_codes')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('news', function (Blueprint $table) {
            $table->dropColumn('unit_codes');
        });

        Schema::table('announcements', function (Blueprint $table) {
            $table->dropColumn('unit_codes');
        });

        Schema::table('agenda_events', function (Blueprint $table) {
            $table->dropColumn('unit_codes');
        });
    }
};
