<?php

namespace App\Models\Concerns;

/**
 * Shared contract for every editorial model that participates in RAG.
 */
interface IndexableContent
{
    /**
     * Category label sent to the chunker ("BERITA", "PENGUMUMAN", …).
     */
    public function ragCategory(): string;

    /**
     * Plain title used when building the chunked text.
     */
    public function ragTitle(): string;

    /**
     * Raw (HTML) body used when building the chunked text.
     */
    public function ragBody(): string;

    /**
     * Short human reference for admin badges.
     */
    public function contentLabel(): string;
}
