<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Services\HumasClient;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class FeedbackController extends Controller
{
    public function __construct(private readonly HumasClient $humas) {}

    public function show(): Response
    {
        return Inertia::render('public/feedback', [
            'units' => $this->humas->units(),
            'jenis' => ['Kritik', 'Saran', 'Keluhan', 'Pertanyaan', 'Apresiasi'],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'nama_pengirim' => ['required', 'string', 'min:3', 'max:150'],
            'kontak_pengirim' => ['nullable', 'string', 'max:120'],
            'unit_id' => ['nullable', 'integer'],
            'jenis_masukan' => ['required', Rule::in(['Kritik', 'Saran', 'Keluhan', 'Pertanyaan', 'Apresiasi'])],
            'judul_masukan' => ['required', 'string', 'min:3', 'max:150'],
            'isi_masukan' => ['required', 'string', 'min:10', 'max:2000'],
        ]);

        $result = $this->humas->submitFeedback([
            'nama_pengirim' => $data['nama_pengirim'],
            'kontak_pengirim' => $data['kontak_pengirim'] ?? null,
            'unit_id' => $data['unit_id'] ?? null,
            'jenis_masukan' => $data['jenis_masukan'],
            'judul_masukan' => $data['judul_masukan'],
            'isi_masukan' => $data['isi_masukan'],
        ]);

        if (! $result['ok']) {
            Inertia::flash('toast', ['type' => 'error', 'message' => $result['message']]);

            return back()->withInput();
        }

        $message = $result['message'];

        if ($result['reference'] !== null) {
            $message .= " (Nomor referensi: {$result['reference']})";
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return back();
    }
}
