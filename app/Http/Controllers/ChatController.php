<?php

namespace App\Http\Controllers;

use App\Services\Rag\RagOrchestratorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ChatController extends Controller
{
    public function __invoke(Request $request, RagOrchestratorService $rag): JsonResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'min:3', 'max:500'],
        ]);

        $result = $rag->ask($validated['message']);

        return response()->json([
            'answer' => $result['answer'],
            'sources' => $result['sources'],
            'refused' => $result['refused'],
        ]);
    }
}
