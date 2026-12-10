<?php

namespace Tests\Unit;

use App\Services\Rag\TextChunkerService;
use Tests\TestCase;

class TextChunkerServiceTest extends TestCase
{
    public function test_preprocess_strips_html_and_normalizes_whitespace(): void
    {
        $service = new TextChunkerService;

        $text = $service->preprocess(
            'Profil Yayasan',
            'profil',
            '<p>Visi   yayasan</p><p> adalah &amp; mulia.</p>',
        );

        $this->assertStringContainsString('Kategori: PROFIL', $text);
        $this->assertStringContainsString('Judul: Profil Yayasan', $text);
        $this->assertStringContainsString('Visi yayasan adalah & mulia.', $text);
        $this->assertStringNotContainsString('<p>', $text);
    }

    public function test_chunk_text_splits_by_token_estimate_and_respects_overlap(): void
    {
        $service = new TextChunkerService;
        $words = array_map(fn (int $i): string => "w{$i}", range(0, 1199));

        $chunks = $service->chunkText(implode(' ', $words), 500, 50);

        $firstChunk = explode(' ', $chunks[0]['text']);
        $secondChunk = explode(' ', $chunks[1]['text']);

        $this->assertSame(385, count($firstChunk));
        $this->assertSame('w0', $firstChunk[0]);
        $this->assertSame('w384', $firstChunk[384]);
        $this->assertSame('w347', $secondChunk[0]);
        $this->assertGreaterThan(450, $chunks[0]['estimated_tokens']);
    }
}
