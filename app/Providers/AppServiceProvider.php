<?php

namespace App\Providers;

use App\ContentType;
use App\Jobs\SyncContentVectorJob;
use App\Jobs\SyncSiteKnowledgeJob;
use App\Models\ContactSetting;
use App\Models\EducationUnit;
use App\Models\FoundationProfile;
use App\Models\ProfilePage;
use App\Services\ErrorPageService;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use Inertia\ExceptionResponse;
use Inertia\Inertia;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->configureMorphMap();
        $this->configureSiteKnowledgeSync();
        $this->configureErrorPages();
    }

    /**
     * Show failed requests in the portal's own design.
     */
    protected function configureErrorPages(): void
    {
        Inertia::handleExceptionsUsing(
            fn (ExceptionResponse $response) => app(ErrorPageService::class)->render($response),
        );
    }

    /**
     * Keep the chatbot in step with contact, unit, and foundation edits.
     */
    protected function configureSiteKnowledgeSync(): void
    {
        foreach ([ContactSetting::class, EducationUnit::class, FoundationProfile::class] as $model) {
            $model::saved(fn () => SyncSiteKnowledgeJob::dispatch()->afterCommit());
            $model::deleted(fn () => SyncSiteKnowledgeJob::dispatch()->afterCommit());
        }

        FoundationProfile::saved(function (): void {
            $page = ProfilePage::query()->firstWhere('slug', ProfilePage::VISION_MISSION_SLUG);

            if ($page !== null) {
                SyncContentVectorJob::dispatch($page->getMorphClass(), $page->getKey())->afterCommit();
            }
        });
    }

    /**
     * Store editorial morph types with short aliases (news, agenda, …) so
     * content_vectors stays readable and stable across model renames.
     */
    protected function configureMorphMap(): void
    {
        Relation::morphMap(array_reduce(
            ContentType::cases(),
            function (array $map, ContentType $type): array {
                $map[$type->value] = $type->model();

                return $map;
            },
            [],
        ));
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        $appUrl = config('app.url');

        if (is_string($appUrl) && str_starts_with($appUrl, 'https://')) {
            URL::forceScheme('https');
        }

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
