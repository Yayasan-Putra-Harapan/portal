<?php

namespace App\Services;

use App\Models\AgendaEvent;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Support\Str;

/**
 * Turns agenda events into calendar entries. Event times are stored as local
 * (WIB) clock times, so they are read in that timezone before conversion.
 */
class CalendarService
{
    private const TIMEZONE = 'Asia/Jakarta';

    public function googleUrl(AgendaEvent $event): string
    {
        return 'https://calendar.google.com/calendar/render?'.http_build_query(array_filter([
            'action' => 'TEMPLATE',
            'text' => $event->title,
            'dates' => implode('/', $this->period($event)),
            'details' => $this->description($event),
            'location' => $event->event_location,
        ]));
    }

    /**
     * iCalendar file (RFC 5545), read by Apple Calendar, Outlook, and others.
     */
    public function ics(AgendaEvent $event): string
    {
        [$start, $end] = $this->period($event);
        $type = $this->isAllDay($event) ? ';VALUE=DATE' : '';
        $lines = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Yayasan Putra Harapan//Portal//ID',
            'BEGIN:VEVENT',
            "UID:agenda-{$event->id}@".parse_url((string) config('app.url'), PHP_URL_HOST),
            'DTSTAMP:'.$this->utc($event->updated_at ?? now()),
            "DTSTART{$type}:{$start}",
            "DTEND{$type}:{$end}",
            'SUMMARY:'.$this->escape($event->title),
            'DESCRIPTION:'.$this->escape($this->description($event)),
            'LOCATION:'.$this->escape((string) $event->event_location),
            'URL:'.route('public.agenda'),
            'END:VEVENT',
            'END:VCALENDAR',
        ];

        return implode("\r\n", array_map($this->fold(...), $lines))."\r\n";
    }

    /**
     * Start and end in calendar notation. Without an end time an event lasts
     * one hour; without a clock time it fills the whole day.
     *
     * @return array{string, string}
     */
    private function period(AgendaEvent $event): array
    {
        $start = $this->local($event->event_starts_at);
        $end = $event->event_ends_at !== null ? $this->local($event->event_ends_at) : null;

        if ($this->isAllDay($event)) {
            return [$start->format('Ymd'), ($end ?? $start)->addDay()->format('Ymd')];
        }

        if ($end === null || $end->lessThanOrEqualTo($start)) {
            $end = $start->addHour();
        }

        return [$this->utc($start), $this->utc($end)];
    }

    private function isAllDay(AgendaEvent $event): bool
    {
        return $event->event_starts_at->format('H:i') === '00:00'
            && ($event->event_ends_at === null || $event->event_ends_at->format('H:i') === '00:00');
    }

    private function local(CarbonInterface $time): CarbonImmutable
    {
        return CarbonImmutable::parse($time->format('Y-m-d H:i:s'), self::TIMEZONE);
    }

    private function utc(CarbonInterface $time): string
    {
        return CarbonImmutable::instance($time)->utc()->format('Ymd\THis\Z');
    }

    private function description(AgendaEvent $event): string
    {
        $text = $event->excerpt ?: html_entity_decode(strip_tags($event->body));

        return Str::limit(Str::squish($text), 500);
    }

    private function escape(string $text): string
    {
        return str_replace(["\r\n", "\n"], '\n', addcslashes($text, '\\;,'));
    }

    /**
     * Content lines may hold 75 bytes; longer ones continue after a space.
     */
    private function fold(string $line): string
    {
        $parts = [];

        while (strlen($line) > 73) {
            $part = mb_strcut($line, 0, 73);
            $parts[] = $part;
            $line = substr($line, strlen($part));
        }

        return implode("\r\n ", [...$parts, $line]);
    }
}
