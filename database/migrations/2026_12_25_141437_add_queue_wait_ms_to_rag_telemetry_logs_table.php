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
        Schema::table('rag_telemetry_logs', function (Blueprint $table) {
            $table->float('queue_wait_ms')->nullable()->after('top_k_config');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('rag_telemetry_logs', function (Blueprint $table) {
            $table->dropColumn('queue_wait_ms');
        });
    }
};
