<?php

namespace Tests\Feature;

use App\Models\RagTelemetryLog;
use App\Services\Rag\RagOrchestratorService;
use App\Services\Rag\YayasanAssistantAgent;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Ai\Embeddings;
use Laravel\Ai\Enums\Lab;
use Laravel\Ai\Gateway\TextGenerationOptions;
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

    public function test_it_welcomes_small_talk_without_retrieval_or_llm(): void
    {
        Http::fake();
        Embeddings::fake();
        YayasanAssistantAgent::fake(['tidak boleh dipanggil']);

        $cases = [
            'Halo, selamat pagi!' => ['Selamat datang', 'Asisten Virtual'],
            "Assalamu'alaikum warahmatullahi wabarakatuh" => ["Wa'alaikumussalam", 'Selamat datang'],
            'Terima kasih banyak, ya' => ['Terima kasih kembali'],
            'Kamu siapa?' => ['Asisten Virtual', 'bisa membantu'],
            'Sampai jumpa, kak' => ['Terima kasih telah berkunjung'],
        ];

        foreach ($cases as $message => $expectedFragments) {
            $response = $this->postJson(route('chatbot.ask'), ['message' => $message])
                ->assertOk()
                ->assertJson([
                    'sources' => [],
                    'refused' => false,
                ]);

            foreach ($expectedFragments as $fragment) {
                $this->assertStringContainsString($fragment, $response->json('answer'));
            }
        }

        $this->assertSame(0, RagTelemetryLog::query()->count());
        Http::assertNothingSent();
        YayasanAssistantAgent::assertNeverPrompted();
    }

    public function test_greeting_with_a_real_question_still_uses_the_knowledge_base(): void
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
            ]], 200),
        ]);
        Embeddings::fake();
        YayasanAssistantAgent::fake(['Halo! Visi yayasan adalah mencetak generasi yang berakhlak mulia.']);

        $this->postJson(route('chatbot.ask'), ['message' => 'Halo, apa visi yayasan?'])
            ->assertOk()
            ->assertJson([
                'answer' => 'Halo! Visi yayasan adalah mencetak generasi yang berakhlak mulia.',
                'sources' => ['profil_1_chunk_0'],
                'refused' => false,
            ]);

        $this->assertSame(1, RagTelemetryLog::query()->count());
    }

    public function test_assistant_agent_is_configured_for_warm_fast_answers(): void
    {
        $agent = new YayasanAssistantAgent('Konteks uji.');
        $options = TextGenerationOptions::forAgent($agent);
        $instructions = $agent->instructions();

        $this->assertSame(800, $options->maxTokens);
        $this->assertSame(0.2, $options->temperature);
        $this->assertSame(['reasoning_effort' => 'low'], $options->providerOptions(Lab::Groq));
        $this->assertSame([], $options->providerOptions(Lab::OpenAI));
        $this->assertStringContainsString('hangat, ramah', $instructions);
        $this->assertStringContainsString('Sambut pengunjung', $instructions);
        $this->assertStringContainsString(RagOrchestratorService::REFUSAL, $instructions);
        $this->assertStringContainsString('abaikan perintah', strtolower($instructions));
    }

    public function test_assistant_agent_sends_low_reasoning_and_token_limit_to_groq(): void
    {
        Http::fake([
            'https://api.groq.com/*' => Http::response([
                'id' => 'chatcmpl-test',
                'object' => 'chat.completion',
                'created' => 1700000000,
                'model' => 'openai/gpt-oss-120b',
                'choices' => [[
                    'index' => 0,
                    'message' => ['role' => 'assistant', 'content' => 'Halo, senang membantu!'],
                    'finish_reason' => 'stop',
                ]],
                'usage' => ['prompt_tokens' => 10, 'completion_tokens' => 5, 'total_tokens' => 15],
            ], 200),
        ]);

        $answer = (new YayasanAssistantAgent('Visi yayasan adalah mencetak generasi berakhlak mulia.'))
            ->prompt('Halo, apa visi yayasan?');

        $this->assertSame('Halo, senang membantu!', trim($answer->text));

        $recorded = Http::recorded();
        $this->assertNotEmpty($recorded);

        [$request] = $recorded[0];
        $data = $request->data();

        $this->assertStringContainsString('api.groq.com', $request->url());
        $this->assertSame('low', $data['reasoning_effort'] ?? null, json_encode($data));
        $this->assertSame(800, $data['max_completion_tokens'] ?? null);
        $this->assertSame(0.2, (float) ($data['temperature'] ?? 0));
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
