<?php

namespace Tests\Feature\Locale;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LocaleControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_switch_own_locale(): void
    {
        $user = User::factory()->create(['locale' => null]);

        $this->actingAs($user)->from('/app')
            ->put('/app/locale', ['locale' => 'en'])
            ->assertStatus(302)
            ->assertRedirect('/app');

        $this->assertSame('en', $user->fresh()->locale);
    }

    public function test_rejects_unsupported_locale(): void
    {
        $user = User::factory()->create(['locale' => 'de']);

        $this->actingAs($user)->from('/app')
            ->put('/app/locale', ['locale' => 'fr'])
            ->assertSessionHasErrors('locale');

        $this->assertSame('de', $user->fresh()->locale);
    }

    public function test_guest_cannot_switch(): void
    {
        $this->put('/app/locale', ['locale' => 'en'])
            ->assertRedirect(route('app.login'));
    }

    public function test_cannot_target_another_user(): void
    {
        $caller = User::factory()->create(['locale' => 'de']);
        $other = User::factory()->create(['locale' => 'de']);

        $this->actingAs($caller)->from('/app')
            ->put('/app/locale', ['locale' => 'en', 'user_id' => $other->id])
            ->assertStatus(302);

        $this->assertSame('en', $caller->fresh()->locale);
        $this->assertSame('de', $other->fresh()->locale);
    }
}
