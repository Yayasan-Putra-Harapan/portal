<?php

namespace App\Http\Controllers\Admin;

use App\Models\ChatQuestion;
use App\Models\Faq;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

/**
 * @extends ContentResourceController<Faq>
 */
class FaqController extends ContentResourceController
{
    protected function model(): string
    {
        return Faq::class;
    }

    protected function viewDir(): string
    {
        return 'faqs';
    }

    protected function routeName(): string
    {
        return 'admin.faqs';
    }

    protected function label(): string
    {
        return 'FAQ';
    }

    protected function minBodyLength(): int
    {
        return 3;
    }

    /**
     * Prefill the form when it is opened from a visitor question.
     *
     * @return array<string, mixed>
     */
    protected function extraDefaults(): array
    {
        $question = ChatQuestion::query()->find(request()->integer('question_id'));

        return $question === null ? [] : [
            'question_id' => $question->id,
            'title' => mb_substr($question->question, 0, 255),
        ];
    }

    public function store(Request $request): RedirectResponse
    {
        $response = parent::store($request);
        $question = ChatQuestion::query()->find($request->integer('question_id'));

        if ($question === null) {
            return $response;
        }

        $question->resolveAll();

        return to_route('admin.chat-questions.index');
    }
}
