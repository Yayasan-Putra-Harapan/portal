<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ChatQuestion;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ChatQuestionController extends Controller
{
    private const FILTERS = ['review', 'liked', 'all'];

    public function index(Request $request): Response
    {
        $filter = in_array($request->query('filter'), self::FILTERS, true) ? $request->query('filter') : 'review';

        // Repeated questions collapse into one row, most asked first.
        $groups = ChatQuestion::query()
            ->selectRaw('max(id) as id, count(*) as asked')
            ->when($filter === 'review', fn (Builder $query) => $query->needsReview())
            ->when($filter === 'liked', fn (Builder $query) => $query->where('rating', 1))
            ->groupBy('question_hash')
            ->orderByDesc('asked')
            ->orderByDesc('id')
            ->paginate(20)
            ->withQueryString();

        $questions = ChatQuestion::query()->findMany($groups->pluck('id'))->keyBy('id');

        return Inertia::render('admin/chat-questions/index', [
            'rows' => $groups->through(fn (ChatQuestion $group): array => [
                'id' => $group->id,
                'asked' => (int) $group->getAttribute('asked'),
                'question' => $questions[$group->id]->question,
                'answer' => $questions[$group->id]->answer,
                'is_answered' => $questions[$group->id]->is_answered,
                'rating' => $questions[$group->id]->rating,
                'resolved' => $questions[$group->id]->resolved_at !== null,
                'created_at' => $questions[$group->id]->created_at?->toIso8601String(),
            ]),
            'filter' => $filter,
            'stats' => $this->stats(),
            'retentionDays' => (int) config('rag.question_retention_days'),
        ]);
    }

    public function resolve(ChatQuestion $question): RedirectResponse
    {
        $question->resolveAll();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Pertanyaan ditandai selesai.']);

        return back();
    }

    /**
     * @return array{total: int, answered: int, liked: int, disliked: int, review: int}
     */
    private function stats(): array
    {
        $recent = fn (): Builder => ChatQuestion::query()->where('created_at', '>=', now()->subDays(30));

        return [
            'total' => $recent()->count(),
            'answered' => $recent()->where('is_answered', true)->count(),
            'liked' => $recent()->where('rating', 1)->count(),
            'disliked' => $recent()->where('rating', -1)->count(),
            'review' => ChatQuestion::query()->needsReview()->distinct()->count('question_hash'),
        ];
    }
}
