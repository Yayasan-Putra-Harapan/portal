<?php

namespace App\Services;

use App\Models\Announcement;
use App\Models\ContactSetting;
use App\Models\News;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Builds the <head> tags of public pages. They travel as the `head` page prop:
 * the root view prints them for crawlers and link previews, and Inertia keeps
 * them up to date while visitors navigate.
 */
class SeoService
{
    private const SITE_NAME = 'Putra Harapan';

    /**
     * Title and description per public route name.
     *
     * @var array<string, array{title: string, description: string}>
     */
    private const PAGES = [
        'home' => [
            'title' => 'Yayasan Pendidikan Islam Putra Harapan',
            'description' => 'Portal resmi Yayasan Pendidikan Islam Putra Harapan Purwokerto: TPA, PG, TK, SD, SMP, dan SMA dalam satu lingkaran pendidikan, dengan pilihan boarding di SMP dan SMA.',
        ],
        'public.profil' => [
            'title' => 'Profil Yayasan',
            'description' => 'Sejarah, visi, misi, nilai, pengurus, dan fasilitas Yayasan Pendidikan Islam Putra Harapan Purwokerto.',
        ],
        'public.units' => [
            'title' => 'Unit Pendidikan',
            'description' => 'Unit pendidikan Putra Harapan Purwokerto: TPA, PG, TK, SD, SMP, dan SMA, dengan pilihan boarding di SMP dan SMA. Usia, program, alamat, dan kontak setiap jenjang.',
        ],
        'public.program' => [
            'title' => 'Program',
            'description' => 'Program lintas jenjang Putra Harapan: tahfidz, boarding school, karakter, literasi numerasi, sains dan teknologi, serta beasiswa.',
        ],
        'public.berita.index' => [
            'title' => 'Berita',
            'description' => 'Berita kegiatan, prestasi, dan kabar terbaru dari unit pendidikan Putra Harapan Purwokerto.',
        ],
        'public.pengumuman.index' => [
            'title' => 'Pengumuman',
            'description' => 'Pengumuman resmi Yayasan Pendidikan Islam Putra Harapan Purwokerto: PPDB, jadwal akademik, libur, dan administrasi.',
        ],
        'public.agenda' => [
            'title' => 'Agenda',
            'description' => 'Agenda kegiatan Yayasan Putra Harapan Purwokerto: open house, trial class, pertemuan orang tua, dan kegiatan sekolah.',
        ],
        'public.galeri' => [
            'title' => 'Galeri',
            'description' => 'Galeri foto dan video kegiatan Yayasan Pendidikan Islam Putra Harapan Purwokerto.',
        ],
        'public.contact' => [
            'title' => 'Kontak',
            'description' => 'Alamat, telepon, email, dan kontak setiap unit Yayasan Pendidikan Islam Putra Harapan Purwokerto.',
        ],
        'public.feedback.show' => [
            'title' => 'Kritik & Saran',
            'description' => 'Kirim kritik, saran, keluhan, atau pertanyaan untuk Yayasan Putra Harapan Purwokerto.',
        ],
        'public.survey.index' => [
            'title' => 'Survei',
            'description' => 'Survei kepuasan layanan Yayasan Putra Harapan Purwokerto.',
        ],
    ];

    /**
     * Fixed public pages, keyed by route name.
     *
     * @return array<string, array{title: string, description: string}>
     */
    public function pages(): array
    {
        return self::PAGES;
    }

    /**
     * Tags of a fixed public page; empty for every other route.
     *
     * @return list<string>
     */
    public function forRequest(Request $request): array
    {
        $name = (string) $request->route()?->getName();
        $page = self::PAGES[$name] ?? null;

        if ($page === null) {
            return [];
        }

        $number = $request->integer('page', 1);

        return $this->tags(
            title: $number > 1 ? "{$page['title']}, halaman {$number}" : $page['title'],
            description: $page['description'],
            canonical: $request->url().($number > 1 ? "?page={$number}" : ''),
            structuredData: $name === 'home' ? $this->organization() : null,
        );
    }

    /**
     * @return list<string>
     */
    public function forPost(News|Announcement $post): array
    {
        $isNews = $post instanceof News;
        $url = route($isNews ? 'public.berita.show' : 'public.pengumuman.show', $post->slug);
        $image = $isNews ? $post->cover_url : null;
        $description = Str::limit(Str::squish($post->excerpt ?: html_entity_decode(strip_tags($post->body))), 200);

        return $this->tags(
            title: $post->title,
            description: $description,
            canonical: $url,
            image: $image,
            type: 'article',
            structuredData: array_filter([
                '@context' => 'https://schema.org',
                '@type' => $isNews ? 'NewsArticle' : 'Article',
                'headline' => $post->title,
                'description' => $description,
                'datePublished' => $post->published_at?->toIso8601String(),
                'dateModified' => $post->updated_at?->toIso8601String(),
                'image' => $this->absolute($image ?? config('seo.share_image')),
                'mainEntityOfPage' => $url,
                'publisher' => [
                    '@type' => 'EducationalOrganization',
                    'name' => 'Yayasan Pendidikan Islam Putra Harapan',
                    'url' => route('home'),
                ],
            ]),
        );
    }

    /**
     * Page that search engines should leave out: search results, errors.
     *
     * @return list<string>
     */
    public function hidden(string $title, ?string $description = null): array
    {
        return array_values(array_filter([
            $this->title($title),
            $description !== null ? $this->meta('name', 'description', $description) : null,
            $this->meta('name', 'robots', 'noindex, follow'),
        ]));
    }

    /**
     * @param  array<string, mixed>|null  $structuredData
     * @return list<string>
     */
    public function tags(
        string $title,
        string $description,
        string $canonical,
        ?string $image = null,
        string $type = 'website',
        ?array $structuredData = null,
    ): array {
        $imageUrl = $this->absolute($image ?? config('seo.share_image'));
        $tags = [
            $this->title($title),
            $this->meta('name', 'description', $description),
            '<link data-inertia="canonical" rel="canonical" href="'.e($canonical).'">',
            $this->meta('property', 'og:type', $type),
            $this->meta('property', 'og:site_name', self::SITE_NAME),
            $this->meta('property', 'og:locale', 'id_ID'),
            $this->meta('property', 'og:title', $title),
            $this->meta('property', 'og:description', $description),
            $this->meta('property', 'og:url', $canonical),
            $this->meta('property', 'og:image', $imageUrl),
            $this->meta('name', 'twitter:card', 'summary_large_image'),
        ];

        if ($structuredData !== null) {
            $json = json_encode($structuredData, JSON_HEX_TAG | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
            $tags[] = '<script data-inertia="structured-data" type="application/ld+json">'.$json.'</script>';
        }

        return $tags;
    }

    /**
     * The site name is added unless the title already ends with it.
     */
    private function title(string $title): string
    {
        $full = str_ends_with($title, self::SITE_NAME) ? $title : $title.' - '.self::SITE_NAME;

        return '<title data-inertia="">'.e($full).'</title>';
    }

    private function meta(string $attribute, string $name, string $content): string
    {
        return '<meta data-inertia="'.$name.'" '.$attribute.'="'.$name.'" content="'.e($content).'">';
    }

    private function absolute(string $path): string
    {
        return str_starts_with($path, 'http') ? $path : url($path);
    }

    /**
     * @return array<string, mixed>
     */
    private function organization(): array
    {
        $contact = ContactSetting::current();

        return array_filter([
            '@context' => 'https://schema.org',
            '@type' => 'EducationalOrganization',
            'name' => 'Yayasan Pendidikan Islam Putra Harapan',
            'url' => route('home'),
            'logo' => url('/img/logo-yayasan.jpg'),
            'address' => $contact->office,
            'telephone' => $contact->phone,
            'email' => $contact->email,
        ]);
    }
}
