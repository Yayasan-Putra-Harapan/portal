<?php

namespace Database\Factories;

use App\Models\ContactSetting;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ContactSetting>
 */
class ContactSettingFactory extends Factory
{
    protected $model = ContactSetting::class;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return ContactSetting::defaults();
    }
}
