<?php

namespace Tests\Feature;

use App\Models\AgendaEvent;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AgendaCalendarTest extends TestCase
{
    use RefreshDatabase;

    public function test_calendar_file_converts_wib_to_utc_and_escapes_text(): void
    {
        $event = AgendaEvent::factory()->create([
            'title' => 'Open house, SD; sesi 1',
            'event_starts_at' => '2027-01-10 08:00:00',
            'event_ends_at' => '2027-01-10 11:30:00',
            'event_location' => 'Aula',
        ]);

        $response = $this->get(route('public.agenda.calendar', $event))->assertOk();
        $content = (string) $response->getContent();

        $this->assertStringStartsWith('text/calendar', (string) $response->headers->get('Content-Type'));
        $this->assertStringContainsString("DTSTART:20270110T010000Z\r\n", $content);
        $this->assertStringContainsString("DTEND:20270110T043000Z\r\n", $content);
        $this->assertStringContainsString('SUMMARY:Open house\, SD\; sesi 1', $content);

        foreach (explode("\r\n", $content) as $line) {
            $this->assertLessThanOrEqual(75, strlen($line));
        }
    }

    public function test_event_without_clock_time_fills_the_day(): void
    {
        $event = AgendaEvent::factory()->create(['event_starts_at' => '2027-01-31 00:00:00']);

        $this->get(route('public.agenda.calendar', $event))
            ->assertSee('DTSTART;VALUE=DATE:20270131')
            ->assertSee('DTEND;VALUE=DATE:20270201');
    }

    public function test_draft_event_has_no_calendar_file(): void
    {
        $event = AgendaEvent::factory()->create(['is_published' => false]);

        $this->get(route('public.agenda.calendar', $event))->assertNotFound();
    }

    public function test_only_upcoming_events_offer_google_calendar(): void
    {
        AgendaEvent::factory()->create(['event_starts_at' => now()->addWeek()->setTime(9, 0)]);
        AgendaEvent::factory()->create(['event_starts_at' => now()->subWeek()]);

        $this->get(route('public.agenda'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('events.0.google_calendar_url', fn (string $url): bool => str_starts_with($url, 'https://calendar.google.com/')
                    && str_contains($url, now()->addWeek()->format('Ymd').'T020000Z'))
                ->where('pastEvents.0.google_calendar_url', null));
    }
}
