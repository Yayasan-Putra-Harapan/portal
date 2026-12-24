<?php

namespace Tests\Feature\Admin;

use App\Jobs\SyncContentVectorJob;
use App\Models\ChatQuestion;
use App\Models\Faq;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ChatQuestionAdminTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_and_non_admins_cannot_read_questions(): void
    {
        $this->get(route('admin.chat-questions.index'))->assertRedirect(route('login'));

        $this->actingAs(User::factory()->withRole('guru')->create())
            ->get(route('admin.chat-questions.index'))
            ->assertForbidden();
    }

    public function test_review_list_groups_repeats_and_hides_good_answers(): void
    {
        ChatQuestion::factory()->unanswered()->create(['question' => 'Biaya SMA?']);
        ChatQuestion::factory()->unanswered()->create(['question' => 'biaya  sma']);
        ChatQuestion::factory()->create(['question' => 'Jawaban buruk?', 'rating' => -1]);
        ChatQuestion::factory()->create(['question' => 'Jawaban baik?', 'rating' => 1]);

        $this->actingAs(User::factory()->create())
            ->get(route('admin.chat-questions.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/chat-questions/index')
                ->has('rows.data', 2)
                ->where('rows.data.0.question', 'biaya  sma')
                ->where('rows.data.0.asked', 2)
                ->where('rows.data.1.question', 'Jawaban buruk?')
                ->where('stats.review', 2));
    }

    public function test_writing_a_faq_from_a_question_indexes_it_and_resolves_every_repeat(): void
    {
        Queue::fake();
        [$question] = ChatQuestion::factory()->unanswered()->count(2)->create(['question' => 'Biaya SMA?']);
        $other = ChatQuestion::factory()->unanswered()->create();
        $admin = User::factory()->create();

        $this->actingAs($admin)
            ->get(route('admin.faqs.create', ['question_id' => $question->id]))
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/faqs/create')
                ->where('defaults.title', 'Biaya SMA?'));

        $this->post(route('admin.faqs.store', ['question_id' => $question->id]), [
            'title' => 'Berapa biaya SMA?',
            'body' => '<p>Rp500.000</p>',
            'is_published' => true,
        ])->assertRedirect(route('admin.chat-questions.index'));

        $faq = Faq::query()->sole();
        Queue::assertPushed(SyncContentVectorJob::class, fn (SyncContentVectorJob $job): bool => $job->contentType === 'faq' && $job->contentId === $faq->id);
        $this->assertSame([$other->id], ChatQuestion::query()->needsReview()->pluck('id')->all());
    }

    public function test_admin_can_resolve_a_question_without_a_faq(): void
    {
        $question = ChatQuestion::factory()->unanswered()->create();

        $this->actingAs(User::factory()->create())
            ->patch(route('admin.chat-questions.resolve', $question))
            ->assertRedirect();

        $this->assertNotNull($question->fresh()->resolved_at);
    }
}
