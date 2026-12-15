<?php

namespace Tests\Feature\Locale;

use App\Models\User;
use App\Settings\GeneralSettings;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SetLocaleTest extends TestCase
{
    use RefreshDatabase;

    private function setDefault(string $locale): void
    {
        $settings = app(GeneralSettings::class);
        $settings->default_locale = $locale;
        $settings->save();
    }

    public function test_authenticated_user_gets_own_locale(): void
    {
        $this->setDefault('de');
        $user = User::factory()->withPermissions(['reports.view' => 1])->create(['locale' => 'en']);

        $this->actingAs($user)->get('/app')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('locale', 'en')
                ->where('availableLocales', ['de', 'en']));

        $this->assertSame('en', app()->getLocale());
    }

    public function test_user_without_locale_follows_default(): void
    {
        $user = User::factory()->withPermissions(['reports.view' => 1])->create(['locale' => null]);

        $this->setDefault('de');
        $this->actingAs($user)->get('/app')
            ->assertInertia(fn (Assert $page) => $page->where('locale', 'de'));
        $this->assertSame('de', app()->getLocale());

        $this->setDefault('en');
        $this->actingAs($user)->get('/app')
            ->assertInertia(fn (Assert $page) => $page->where('locale', 'en'));
        $this->assertSame('en', app()->getLocale());
    }

    public function test_guest_uses_accept_language(): void
    {
        $this->setDefault('en');

        $this->get('/app/login', ['Accept-Language' => 'de-AT,de;q=0.9,en;q=0.8'])
            ->assertInertia(fn (Assert $page) => $page->where('locale', 'de'));

        $this->get('/app/login', ['Accept-Language' => 'en-US'])
            ->assertInertia(fn (Assert $page) => $page->where('locale', 'en'));

        // Unsupported language: the default applies (switch it to prove it is not a hardcoded fallback).
        $this->setDefault('de');
        $this->get('/app/login', ['Accept-Language' => 'fr-FR,fr;q=0.9'])
            ->assertInertia(fn (Assert $page) => $page->where('locale', 'de'));

        $this->setDefault('en');
        $this->get('/app/login', ['Accept-Language' => 'fr-FR,fr;q=0.9'])
            ->assertInertia(fn (Assert $page) => $page->where('locale', 'en'));

        // No header at all: the default applies.
        $this->setDefault('de');
        $this->call('GET', '/app/login', server: ['HTTP_ACCEPT_LANGUAGE' => ''])
            ->assertInertia(fn (Assert $page) => $page->where('locale', 'de'));
    }
}
