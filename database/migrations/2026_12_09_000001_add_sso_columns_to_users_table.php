<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('password')->nullable()->change();
            $table->string('sso_sub')->nullable()->unique()->after('id');
            $table->string('username')->nullable()->after('name');
            $table->string('role')->nullable()->after('email');
            $table->json('roles')->nullable()->after('role');
            $table->unsignedBigInteger('unit_id')->nullable()->after('roles');
            $table->boolean('is_aktif')->default(true)->after('unit_id');
            $table->json('sso_attributes')->nullable()->after('is_aktif');
            $table->timestamp('last_sso_sync_at')->nullable()->after('sso_attributes');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['sso_sub']);
            $table->dropColumn([
                'sso_sub', 'username', 'role', 'roles', 'unit_id',
                'is_aktif', 'sso_attributes', 'last_sso_sync_at',
            ]);
        });
    }
};
