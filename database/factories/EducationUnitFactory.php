<?php

namespace Database\Factories;

use App\Models\EducationUnit;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<EducationUnit>
 */
class EducationUnitFactory extends Factory
{
    protected $model = EducationUnit::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $level = fake()->randomElement(['PAUD', 'SD', 'SMP', 'SMA']);

        return [
            'slug' => Str::lower($level).'-'.fake()->unique()->numberBetween(1, 999999),
            'level' => $level,
            'name' => $level.' Putra Harapan',
            'ages' => fake()->randomElement(['3–6 tahun', '6–12 tahun', '12–15 tahun', '15–18 tahun']),
            'tagline' => fake()->sentence(4),
            'description' => fake()->paragraph(),
            'programs' => ['Program khas satu', 'Program khas dua'],
            'address' => fake()->address(),
            'phone' => '0281-'.fake()->numerify('######'),
            'email' => fake()->unique()->safeEmail(),
            'website' => 'https://'.Str::lower($level).'.putra-harapan.sch.id',
            'photo_path' => '/images/portal/sd-4.jpg',
            'photo_alt' => fake()->sentence(6),
            'caption' => fake()->sentence(6),
            'sort_order' => 0,
        ];
    }
}
