<?php

namespace App\Models;

use Database\Factories\ChatQuestionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\MassPrunable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * Anonymous record of a chatbot question, used to find missing knowledge.
 *
 * @property int $id
 * @property string $token
 * @property string $question
 * @property string $question_hash
 * @property string|null $answer
 * @property bool $is_answered
 * @property int|null $rating
 * @property Carbon|null $resolved_at
 * @property Carbon|null $created_at
 */
#[Fillable(['question', 'question_hash', 'answer', 'is_answered', 'rating', 'resolved_at'])]
class ChatQuestion extends Model
{
    public const UPDATED_AT = null;

    /** @use HasFactory<ChatQuestionFactory> */
    use HasFactory;

    use HasUuids;
    use MassPrunable;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_answered' => 'boolean',
            'rating' => 'integer',
            'resolved_at' => 'datetime',
        ];
    }

    /**
     * The public token is the UUID; the primary key stays an integer.
     *
     * @return list<string>
     */
    public function uniqueIds(): array
    {
        return ['token'];
    }

    public static function record(string $question, string $answer, bool $isAnswered): self
    {
        $masked = self::maskPersonalData($question);

        return self::create([
            'question' => $masked,
            'question_hash' => self::hashFor($masked),
            'answer' => $answer,
            'is_answered' => $isAnswered,
        ]);
    }

    /**
     * Mark this question and every repeat of it as followed up.
     */
    public function resolveAll(): void
    {
        static::query()
            ->where('question_hash', $this->question_hash)
            ->whereNull('resolved_at')
            ->update(['resolved_at' => now()]);
    }

    /**
     * Same hash for questions that differ only in case, punctuation, or spacing.
     */
    public static function hashFor(string $question): string
    {
        return hash('sha256', Str::of($question)
            ->lower()
            ->replaceMatches('/[^\p{L}\p{N}]+/u', ' ')
            ->trim()
            ->toString());
    }

    /**
     * Visitors may type contact details; phone, ID, and email never get stored.
     */
    public static function maskPersonalData(string $text): string
    {
        return (string) preg_replace(
            ['/[^\s@]+@[^\s@]+\.[^\s@]+/u', '/\+?\d(?:[\s.\-()]{0,2}\d){8,}/'],
            ['[email]', '[nomor]'],
            $text,
        );
    }

    /**
     * @return Builder<static>
     */
    public function prunable(): Builder
    {
        return static::query()->where('created_at', '<', now()->subDays((int) config('rag.question_retention_days')));
    }

    /**
     * Unanswered or disliked questions nobody has followed up yet.
     *
     * @param  Builder<$this>  $query
     * @return Builder<$this>
     */
    #[Scope]
    protected function needsReview(Builder $query): Builder
    {
        return $query->whereNull('resolved_at')
            ->where(fn (Builder $query) => $query->where('is_answered', false)->orWhere('rating', -1));
    }
}
