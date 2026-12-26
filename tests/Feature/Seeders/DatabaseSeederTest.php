<?php

namespace Tests\Feature\Seeders;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DatabaseSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_seeded_admin_can_sign_in_and_use_the_whole_app(): void
    {
        Storage::fake();

        $this->seed(DatabaseSeeder::class);

        $admin = User::query()->where('email', 'hello@noix.dev')->sole();
        $this->assertTrue($admin->login_enabled);
        $this->assertTrue($admin->isSuperuser());
    }
}
