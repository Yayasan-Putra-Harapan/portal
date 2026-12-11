<?php

namespace Tests\Feature;

use App\Models\RagTelemetryLog;
use App\Services\Rag\RagOrchestratorService;
use App\Services\Rag\YayasanAssistantAgent;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Ai\Embeddings;
use Tests\TestCase;

class RagChatTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_answers_from_retrieved_context_and_records_telemetry(): void
    {
        Http::fake([
            '*points/search*' => Http::response(['result' => [
                [
                    'id' => '0b8f0a4e-1111-4222-8333-944455556666',
                    'score' => 0.92,
                    'payload' => [
                        'deterministic_key' => 'profil_1_chunk_0',
                        'chunk_text' => 'Visi yayasan adalah mencetak generasi yang berakhlak mulia.',
                    ],
                ],
                [
                    'id' => '0b8f0a4e-2222-4222-8333-944455556666',
                    'score' => 0.61,
                    'payload' => [
                        'deterministic_key' => 'profil_1_chunk_1',
                        'chunk_text' => 'Misi yayasan mencakup penyediaan fasilitas belajar.',
                    ],
                ],
                [
                    'id' => '0b8f0a4e-3333-4222-8333-944455556666',
                    'score' => 0.48,
                    'payload' => [
                        'deterministic_key' => 'profil_1_chunk_2',
                        'chunk_text' => 'Pengembangan karakter melalui ekstrakurikuler.',
                    ],
                ],
            ]], 200),
        ]);
        Embeddings::fake();
        YayasanAssistantAgent::fake(['Visi yayasan adalah mencetak generasi yang berakhlak mulia.']);

        $this->postJson(route('chatbot.ask'), ['message' => 'Apa visi yayasan?'])
            ->assertOk()
            ->assertJson([
                'answer' => 'Visi yayasan adalah mencetak generasi yang berakhlak mulia.',
                'sources' => ['profil_1_chunk_0', 'profil_1_chunk_1', 'profil_1_chunk_2'],
            ]);

        $telemetry = RagTelemetryLog::query()->sole();

        $this->assertSame('chat_query', $telemetry->operation_type);
        $this->assertSame(3, $telemetry->top_k_config);
        $this->assertSame(['profil_1_chunk_0', 'profil_1_chunk_1', 'profil_1_chunk_2'], $telemetry->retrieved_keys);
        $this->assertNotNull($telemetry->embedding_ms);
        $this->assertNotNull($telemetry->llm_generation_ms);
    }

    public function test_it_refuses_when_no_chunk_passes_the_threshold(): void
    {
        Http::fake([
            '*points/search*' => Http::response(['result' => [
                ['id' => 'x', 'score' => 0.10, 'payload' => ['deterministic_key' => 'profil_1_chunk_0', 'chunk_text' => 'Tidak relevan.']],
            ]], 200),
        ]);
        Embeddings::fake();
        YayasanAssistantAgent::fake(['seharusnya tidak dipanggil']);

        $this->postJson(route('chatbot.ask'), ['message' => 'Bagaimana cuaca hari ini?'])
            ->assertOk()
            ->assertJson(['answer' => RagOrchestratorService::REFUSAL]);

        $telemetry = RagTelemetryLog::query()->sole();

        $this->assertSame([], $telemetry->retrieved_keys);
        $this->assertNull($telemetry->llm_generation_ms);
    }

    public function test_message_is_required_and_bounded(): void
    {
        $this->postJson(route('chatbot.ask'), ['message' => 'ab'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('message');

        $this->postJson(route('chatbot.ask'), ['message' => str_repeat('a', 501)])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('message');
    }
}
