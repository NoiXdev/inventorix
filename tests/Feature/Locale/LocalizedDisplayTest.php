<?php

namespace Tests\Feature\Locale;

use App\Models\Accessory;
use App\Models\Asset;
use App\Models\Maintenance;
use App\Models\User;
use App\Reports\AssetAgingReport;
use App\Reports\AssetsPerEmployeeReport;
use App\Reports\MaintenanceHistoryReport;
use App\Settings\GeneralSettings;
use App\Support\Accessories\AccessoryHistory;
use App\Support\Locale\Locales;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\App;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\LaravelSettings\Exceptions\MissingSettings;
use Tests\TestCase;

class LocalizedDisplayTest extends TestCase
{
    use RefreshDatabase;

    private function actor(string $locale): User
    {
        return User::factory()->superuser()->create(['login_enabled' => true, 'locale' => $locale]);
    }

    public function test_stored_check_out_target_prefix_is_translated_when_shown(): void
    {
        $accessory = Accessory::factory()->create();
        foreach (['User: Ada', 'Location: Lager (×2)', 'Asset: Laptop 7', 'Former holder: —', 'Free text: kept'] as $target) {
            activity()->performedOn($accessory)->event('checked_out')->withProperties(['target' => $target])->log('checked_out');
        }

        $notes = fn (): array => collect(AccessoryHistory::for($accessory->fresh()))->where('event', 'checked_out')->pluck('note')->values()->all();

        App::setLocale('de');
        $this->assertEqualsCanonicalizing(
            ['Benutzer: Ada', 'Standort: Lager (×2)', 'Asset: Laptop 7', 'Früherer Inhaber: —', 'Free text: kept'],
            $notes(),
        );

        App::setLocale('en');
        $this->assertEqualsCanonicalizing(
            ['User: Ada', 'Location: Lager (×2)', 'Asset: Laptop 7', 'Former holder: —', 'Free text: kept'],
            $notes(),
        );
    }

    public function test_report_money_is_localized_on_the_web_page(): void
    {
        Asset::factory()->create(['purchase_date' => now()->subYears(5), 'purchase_cost' => 1234.5]);

        $this->actingAs($this->actor('de'))->get('/app/reports/asset_aging')
            ->assertInertia(fn (Assert $p) => $p->where('rows.0.5', '1.234,50')->etc());

        $this->actingAs($this->actor('en'))->get('/app/reports/asset_aging')
            ->assertInertia(fn (Assert $p) => $p->where('rows.0.5', '1,234.50')->etc());
    }

    public function test_report_money_is_localized_in_pdfs_but_exports_stay_numeric(): void
    {
        $owner = User::factory()->create();
        $asset = Asset::factory()->create([
            'purchase_date' => now()->subYears(5), 'purchase_cost' => 1234.5,
            'assignee_type' => User::class, 'assignee_id' => $owner->id,
        ]);
        Maintenance::factory()->create(['asset_id' => $asset->id, 'cost' => '2345.60']);

        Locales::using('de', function () {
            $this->assertSame('1.234,50', app(AssetAgingReport::class)->setFilters([])->pdfData()['rows'][0][5]);
            $this->assertContains('1.234,50', app(AssetsPerEmployeeReport::class)->setFilters([])->pdfData()['groups'][0]['rows'][0]);
            $this->assertSame('2.345,60', app(MaintenanceHistoryReport::class)->setFilters([])->pdfData()['rows'][0][8]);
        });

        Locales::using('en', function () {
            $this->assertSame('1,234.50', app(AssetAgingReport::class)->setFilters([])->pdfData()['rows'][0][5]);
            $this->assertSame('2,345.60', app(MaintenanceHistoryReport::class)->setFilters([])->pdfData()['rows'][0][8]);
        });

        // xlsx/csv rows keep the raw number.
        Locales::using('de', function () {
            $this->assertEquals(1234.5, (float) app(AssetAgingReport::class)->setFilters([])->reportRows()[0][5]);
            $this->assertSame('2345.60', app(MaintenanceHistoryReport::class)->setFilters([])->reportRows()[0][8]);
        });
    }

    public function test_default_locale_falls_back_to_config_when_settings_are_missing(): void
    {
        config(['app.default_locale' => 'en']);
        $this->app->bind(GeneralSettings::class, fn () => throw MissingSettings::create(GeneralSettings::class, ['default_locale'], 'loading'));

        $this->assertSame('en', Locales::default());
    }
}
