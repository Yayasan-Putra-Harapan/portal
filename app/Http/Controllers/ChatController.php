<?php

namespace App\Http\Controllers;

use App\Models\ChatQuestion;
use App\Services\Rag\RagOrchestratorService;
use Generator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class ChatController extends Controller
{
    private const UNAVAILABLE = 'Asisten sedang tidak dapat dihubungi. Silakan coba beberapa saat lagi.';

    public function __construct(private readonly RagOrchestratorService $rag) {}

    public function ask(Request $request): JsonResponse
    {
        $validated = $this->validated($request);

        try {
            $result = $this->rag->ask($validated['message'], $validated['history'] ?? []);
        } catch (Throwable $e) {
            report($e);

            return response()->json(['message' => self::UNAVAILABLE], 503);
        }

        return response()->json([
            'answer' => $result['answer'],
            'sources' => $result['sources'],
            ...$this->outcome($validated['message'], $result),
        ]);
    }

    /**
     * Send the answer as newline-delimited JSON while the model writes it:
     * {"type":"delta"} pieces, then one {"type":"done"} or {"type":"error"}.
     */
    public function stream(Request $request): StreamedResponse
    {
        $validated = $this->validated($request);

        return response()->stream(function () use ($validated): Generator {
            try {
                $answer = $this->rag->stream($validated['message'], $validated['history'] ?? []);

                foreach ($answer as $delta) {
                    yield $this->line(['type' => 'delta', 'text' => $delta]);
                }

                yield $this->line(['type' => 'done', ...$this->outcome($validated['message'], $answer->getReturn())]);
            } catch (Throwable $e) {
                report($e);

                yield $this->line(['type' => 'error', 'message' => self::UNAVAILABLE]);
            }
        }, 200, [
            'Content-Type' => 'application/x-ndjson',
            'Cache-Control' => 'no-cache, no-transform',
            'X-Accel-Buffering' => 'no',
        ]);
    }

    public function rate(Request $request, ChatQuestion $question): Response
    {
        $validated = $request->validate(['rating' => ['required', 'integer', 'in:1,-1']]);

        $question->update(['rating' => $validated['rating']]);

        return response()->noContent();
    }

    /**
     * @return array{message: string, history?: array<int, array{role: string, text: string}>}
     */
    private function validated(Request $request): array
    {
        return $request->validate([
            'message' => ['required', 'string', 'min:3', 'max:500'],
            'history' => ['sometimes', 'array', 'max:6'],
            'history.*.role' => ['required', 'string', 'in:user,assistant'],
            'history.*.text' => ['required', 'string', 'max:3000'],
        ]);
    }

    /**
     * Log the question and describe the result. Greetings are not logged, and
     * a logging problem must never cost the visitor an answer.
     *
     * @param  array{answer: string, refused: bool, small_talk: bool, links: list<array{title: string, url: string}>}  $result
     * @return array{refused: bool, links: list<array{title: string, url: string}>, token: string|null}
     */
    private function outcome(string $question, array $result): array
    {
        $token = $result['small_talk'] ? null : rescue(
            fn (): string => ChatQuestion::record($question, $result['answer'], ! $result['refused'])->token,
        );

        return ['refused' => $result['refused'], 'links' => $result['links'], 'token' => $token];
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function line(array $payload): string
    {
        return json_encode($payload, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE)."\n";
    }
}
