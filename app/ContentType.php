<?php

namespace App;

use App\Models\AgendaEvent;
use App\Models\Announcement;
use App\Models\Faq;
use App\Models\News;
use App\Models\ProfilePage;
use App\Models\Program;
use Illuminate\Database\Eloquent\Model;

enum ContentType: string
{
    case News = 'news';
    case Announcement = 'announcement';
    case Agenda = 'agenda';
    case Program = 'program';
    case Profile = 'profile';
    case Faq = 'faq';

    /**
     * Human label shown in navigation and page titles.
     */
    public function label(): string
    {
        return match ($this) {
            self::News => 'Berita',
            self::Announcement => 'Pengumuman',
            self::Agenda => 'Agenda',
            self::Program => 'Program',
            self::Profile => 'Profil',
            self::Faq => 'FAQ',
        };
    }

    /**
     * Plural label used for collection pages.
     */
    public function pluralLabel(): string
    {
        return match ($this) {
            self::News => 'Berita',
            self::Announcement => 'Pengumuman',
            self::Agenda => 'Agenda',
            self::Program => 'Program',
            self::Profile => 'Profil',
            self::Faq => 'FAQ',
        };
    }

    /**
     * URL segment used by the admin resource and the public portal.
     */
    public function slug(): string
    {
        return match ($this) {
            self::News => 'berita',
            self::Announcement => 'pengumuman',
            self::Agenda => 'agenda',
            self::Program => 'program',
            self::Profile => 'profil',
            self::Faq => 'faq',
        };
    }

    /**
     * Fully qualified Eloquent model handling this content type.
     *
     * @return class-string<News>|class-string<Announcement>|class-string<AgendaEvent>|class-string<Program>|class-string<ProfilePage>|class-string<Faq>
     */
    public function model(): string
    {
        return match ($this) {
            self::News => News::class,
            self::Announcement => Announcement::class,
            self::Agenda => AgendaEvent::class,
            self::Program => Program::class,
            self::Profile => ProfilePage::class,
            self::Faq => Faq::class,
        };
    }

    /**
     * Inertia view directory (under admin/ and public/).
     */
    public function view(): string
    {
        return $this->value;
    }

    /**
     * Resolve the type from a morph alias stored on a model.
     */
    public static function fromModel(Model $model): self
    {
        return self::from($model->getMorphClass());
    }
}
