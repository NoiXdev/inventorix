<?php

namespace Database\Factories;

use App\Enums\MaintenanceType;
use App\Models\Asset;
use App\Models\Maintenance;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Maintenance> */
class MaintenanceFactory extends Factory
{
    protected $model = Maintenance::class;

    public function definition(): array
    {
        return [
            'asset_id' => Asset::factory(),
            'type' => fake()->randomElement(MaintenanceType::cases())->value,
            'title' => fake()->sentence(3),
            'notes' => fake()->paragraph(),
            'start_date' => now()->subDays(fake()->numberBetween(0, 60))->toDateString(),
            'completion_date' => null,
            'is_warranty' => false,
        ];
    }
}
