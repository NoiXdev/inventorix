<?php

namespace Tests\Feature\Locale;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class GuestLocaleTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_choice_beats_the_browser_language(): void
    {
        $this->withHeader('Accept-Language', 'en-US')
            ->put('/app/guest-locale', ['locale' => 'de'])
            ->assertRedirect();

        $this->withHeader('Accept-Language', 'en-US')
            ->get('/app/login')
            ->assertInertia(fn (Assert $page) => $page->where('locale', 'de'));
    }

    public function test_rejects_unsupported_locale(): void
    {
        $this->put('/app/guest-locale', ['locale' => 'fr'])->assertSessionHasErrors('locale');
        $this->assertNull(session('guest_locale'));
    }

    public function test_signed_in_user_cannot_use_the_guest_endpoint(): void
    {
        $user = User::factory()->create(['locale' => 'de']);

        $this->actingAs($user)->put('/app/guest-locale', ['locale' => 'en'])->assertRedirect();

        $this->assertSame('de', $user->fresh()->locale);
    }

    public function test_login_carries_the_choice_to_a_user_without_own_language(): void
    {
        $user = User::factory()->create(['password' => bcrypt('secret-password'), 'login_enabled' => true, 'locale' => null]);

        $this->put('/app/guest-locale', ['locale' => 'en']);
        $this->post('/app/login', ['email' => $user->email, 'password' => 'secret-password'])->assertRedirect('/app');

        $this->assertSame('en', $user->fresh()->locale);
    }

    public function test_login_keeps_a_users_own_language(): void
    {
        $user = User::factory()->create(['password' => bcrypt('secret-password'), 'login_enabled' => true, 'locale' => 'de']);

        $this->put('/app/guest-locale', ['locale' => 'en']);
        $this->post('/app/login', ['email' => $user->email, 'password' => 'secret-password'])->assertRedirect('/app');

        $this->assertSame('de', $user->fresh()->locale);
    }

    public function test_login_without_a_guest_choice_leaves_the_language_empty(): void
    {
        $user = User::factory()->create(['password' => bcrypt('secret-password'), 'login_enabled' => true, 'locale' => null]);

        $this->withHeader('Accept-Language', 'en-US')
            ->post('/app/login', ['email' => $user->email, 'password' => 'secret-password'])
            ->assertRedirect('/app');

        $this->assertNull($user->fresh()->locale);
    }
}
