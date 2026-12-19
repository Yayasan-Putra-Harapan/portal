<?php

namespace Database\Factories;

use App\Models\FoundationProfile;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<FoundationProfile>
 */
class FoundationProfileFactory extends Factory
{
    protected $model = FoundationProfile::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return FoundationProfile::defaults();
    }
}
