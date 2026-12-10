<?php

namespace App\Services;

use DOMDocument;
use DOMElement;
use DOMNode;

/**
 * Minimal allow-list sanitizer for rich-text content authored in the admin
 * WYSIWYG editor. It keeps only the tags and attributes the Tiptap toolbar can
 * produce, strips scripts/styles/handlers, and makes all links and images safe.
 *
 * This intentionally avoids a heavy dependency: the editor output surface is
 * known and small, so a focused allow-list is enough to render HTML in Blade
 * and React without risking stored XSS.
 */
class HtmlSanitizer
{
    /**
     * Tag => allowed attributes.
     *
     * @var array<string, list<string>>
     */
    private const array ALLOWED = [
        'p' => [],
        'br' => [],
        'strong' => [],
        'b' => [],
        'em' => [],
        'i' => [],
        'u' => [],
        's' => [],
        'del' => [],
        'code' => [],
        'pre' => [],
        'blockquote' => [],
        'h1' => [],
        'h2' => [],
        'h3' => [],
        'h4' => [],
        'h5' => [],
        'h6' => [],
        'ul' => [],
        'ol' => ['start'],
        'li' => [],
        'hr' => [],
        'a' => ['href', 'title', 'target', 'rel'],
        'img' => ['src', 'alt', 'title', 'width', 'height'],
        'table' => [],
        'thead' => [],
        'tbody' => [],
        'tr' => [],
        'th' => ['colspan', 'rowspan'],
        'td' => ['colspan', 'rowspan'],
        'span' => ['style'],
    ];

    public function clean(?string $html): string
    {
        $html = trim((string) $html);

        if ($html === '') {
            return '';
        }

        $document = new DOMDocument('1.0', 'UTF-8');
        $previous = libxml_use_internal_errors(true);

        $document->loadHTML(
            '<?xml encoding="UTF-8"><div id="root">'.$html.'</div>',
            LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD,
        );

        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        $root = $document->getElementById('root');

        if (! $root) {
            return '';
        }

        for ($i = $root->childNodes->length - 1; $i >= 0; $i--) {
            $this->sanitizeNode($root->childNodes->item($i));
        }

        $output = '';

        foreach ($root->childNodes as $child) {
            $output .= $document->saveHTML($child);
        }

        return $output;
    }

    private function sanitizeNode(DOMNode $node): void
    {
        if ($node instanceof DOMElement) {
            $tag = strtolower($node->tagName);

            if (! array_key_exists($tag, self::ALLOWED)) {
                $this->unwrap($node);

                return;
            }

            $this->sanitizeAttributes($node, $tag);
        }

        for ($i = $node->childNodes->length - 1; $i >= 0; $i--) {
            $child = $node->childNodes->item($i);

            if ($child) {
                $this->sanitizeNode($child);
            }
        }
    }

    private function sanitizeAttributes(DOMElement $element, string $tag): void
    {
        $allowed = self::ALLOWED[$tag];

        for ($i = $element->attributes->length - 1; $i >= 0; $i--) {
            $attribute = $element->attributes->item($i);

            if (! $attribute || ! in_array(strtolower($attribute->nodeName), $allowed, true)) {
                if ($attribute !== null) {
                    $element->removeAttribute($attribute->nodeName);
                }

                continue;
            }

            $name = strtolower($attribute->nodeName);
            $value = trim($attribute->nodeValue ?? '');

            if ($name === 'href' || $name === 'src') {
                if (! $this->isSafeUrl($value)) {
                    $element->removeAttribute($name);
                }
            }

            if ($name === 'style' && ! $this->isSafeStyle($value)) {
                $element->removeAttribute('style');
            }
        }

        if ($tag === 'a') {
            $element->setAttribute('rel', 'noopener noreferrer');

            if ($element->getAttribute('target') === '_blank') {
                $element->setAttribute('rel', 'noopener noreferrer');
            }
        }
    }

    private function unwrap(DOMElement $element): void
    {
        $parent = $element->parentNode;

        if (! $parent) {
            return;
        }

        while ($element->firstChild) {
            $parent->insertBefore($element->firstChild, $element);
        }

        $parent->removeChild($element);
    }

    private function isSafeUrl(string $url): bool
    {
        $url = trim($url);

        if ($url === '') {
            return false;
        }

        if (str_starts_with($url, '/') || str_starts_with($url, '#')) {
            return true;
        }

        $scheme = strtolower((string) parse_url($url, PHP_URL_SCHEME));

        if ($scheme === '') {
            return true;
        }

        if (in_array($scheme, ['http', 'https', 'mailto', 'tel'], true)) {
            return true;
        }

        if ($scheme === 'data') {
            return (bool) preg_match('#^data:image/(png|jpe?g|gif|webp);base64,#i', $url);
        }

        return false;
    }

    private function isSafeStyle(string $style): bool
    {
        return ! preg_match('/(expression|javascript:|url\s*\(|@import|behavior\s*:)/i', $style);
    }
}
