<?php

namespace App\Models\Concerns;

use App\Models\ContentVector;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\MorphMany;

/**
 * Default implementation of the shared editorial behaviour: publishing scope
 * and polymorphic vector relation.
 *
 * Models using this trait only need to declare their own casts() and the
 * ragCategory()/contentLabel() helpers required by the contract.
 */
trait HasIndexableContent
{
    /**
     * @return MorphMany<ContentVector, $this>
     */
    public function contentVectors(): MorphMany
    {
        return $this->morphMany(ContentVector::class, 'content');
    }

    /**
     * @param  Builder<$this>  $query
     * @return Builder<$this>
     */
    #[Scope]
    protected function published(Builder $query): Builder
    {
        return $query->where('is_published', true)
            ->whereNotNull('published_at')
            ->where('published_at', '<=', now());
    }
}
