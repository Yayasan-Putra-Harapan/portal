<?php

namespace App\Services\Rag;

class TextChunkerService
{
    /**
     * Clean HTML and normalize whitespace before chunking.
     */
    public function preprocess(string $title, string $category, string $htmlBody): string
    {
        $cleanBody = strip_tags(str_replace('<', ' <', $htmlBody));
        $cleanBody = html_entity_decode($cleanBody, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $cleanBody = preg_replace('/\s+/', ' ', trim($cleanBody));

        return 'Kategori: '.strtoupper($category)."\nJudul: {$title}\nIsi Informasi: {$cleanBody}";
    }

    /**
     * Chunk a whole document, repeating its category and title on every chunk
     * so later passages stay findable and understandable on their own.
     *
     * @return array<int, array{text: string, estimated_tokens: int}>
     */
    public function chunkDocument(string $title, string $category, string $htmlBody, int $chunkSizeTokens = 500, int $overlapTokens = 50): array
    {
        $header = $this->preprocess($title, $category, '');
        $chunks = $this->chunkText($this->preprocess($title, $category, $htmlBody), $chunkSizeTokens, $overlapTokens);

        foreach ($chunks as $index => $chunk) {
            if ($index > 0) {
                $text = "{$header}{$chunk['text']}";
                $chunks[$index] = [
                    'text' => $text,
                    'estimated_tokens' => (int) round(count(explode(' ', $text)) * 1.3),
                ];
            }
        }

        return $chunks;
    }

    /**
     * Split text into chunks by target token size and overlap.
     *
     * Note: one Indonesian word is roughly 1.3 tokens.
     *
     * @return array<int, array{text: string, estimated_tokens: int}>
     */
    public function chunkText(string $text, int $chunkSizeTokens = 500, int $overlapTokens = 50): array
    {
        $words = explode(' ', $text);
        $wordsPerChunk = (int) max(1, round($chunkSizeTokens / 1.3));
        $overlapWords = (int) max(0, round($overlapTokens / 1.3));
        $step = max(1, $wordsPerChunk - $overlapWords);

        $chunks = [];
        $totalWords = count($words);

        for ($i = 0; $i < $totalWords; $i += $step) {
            $slice = array_slice($words, $i, $wordsPerChunk);

            if (empty($slice)) {
                break;
            }

            $chunks[] = [
                'text' => implode(' ', $slice),
                'estimated_tokens' => (int) round(count($slice) * 1.3),
            ];

            if ($i + $wordsPerChunk >= $totalWords) {
                break;
            }
        }

        return $chunks;
    }
}
