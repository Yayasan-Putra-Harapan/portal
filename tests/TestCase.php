<?php

namespace Tests;

use App\Jobs\SyncSiteKnowledgeJob;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Queue;
use Laravel\Fortify\Features;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Saving contact, unit, or foundation data dispatches this job, which
        // would otherwise call Gemini and Qdrant through the sync queue.
        Queue::fake([SyncSiteKnowledgeJob::class]);
    }

    protected function skipUnlessFortifyHas(string $feature, ?string $message = null): void
    {
        if (! Features::enabled($feature)) {
            $this->markTestSkipped($message ?? "Fortify feature [{$feature}] is not enabled.");
        }
    }
}
