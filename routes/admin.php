<?php

use App\Http\Controllers\Admin\AgendaController;
use App\Http\Controllers\Admin\AnnouncementController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\GalleryController;
use App\Http\Controllers\Admin\NewsController;
use App\Http\Controllers\Admin\ProfileController;
use App\Http\Controllers\Admin\ProgramController;
use App\Http\Controllers\Admin\RagController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', DashboardController::class)->name('dashboard');

    Route::get('rag', [RagController::class, 'index'])->name('rag.index');
    Route::post('rag/reindex', [RagController::class, 'reindex'])->name('rag.reindex');
    Route::post('rag/reindex/{contentType}/{record}', [RagController::class, 'reindexRecord'])->name('rag.reindex.record');

    Route::resource('news', NewsController::class)
        ->except(['show'])
        ->parameters(['news' => 'record']);

    Route::resource('announcements', AnnouncementController::class)
        ->except(['show'])
        ->parameters(['announcements' => 'record']);

    Route::resource('agenda', AgendaController::class)
        ->except(['show'])
        ->parameters(['agenda' => 'record']);

    Route::resource('programs', ProgramController::class)
        ->except(['show'])
        ->parameters(['programs' => 'record']);

    Route::resource('profile', ProfileController::class)
        ->except(['show'])
        ->parameters(['profile' => 'record']);

    Route::resource('gallery', GalleryController::class)
        ->except(['show'])
        ->parameters(['gallery' => 'gallery']);
});
