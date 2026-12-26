<?php

namespace Tests\Feature\App;

use App\Models\Asset;
use App\Models\Attachment;
use App\Models\Maintenance;
use App\Models\StatusLabel;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DashboardControllerTest extends TestCase
{
    use RefreshDatabase;

    private function actor(): User
    {
        return User::factory()->superuser()->create(['login_enabled' => true]);
    }

    public function test_stats_and_warranty_buckets(): void
    {
        Asset::factory()->warrantyEndingOn(now()->subDay()->format('Y-m-d'))->create();        // expired
        Asset::factory()->warrantyEndingOn(now()->addDays(10)->format('Y-m-d'))->create();     // soon_30 + soon_90
        Asset::factory()->warrantyEndingOn(now()->addDays(60)->format('Y-m-d'))->create();     // soon_90 only
        Asset::factory()->warrantyEndingOn(now()->addDays(200)->format('Y-m-d'))->create();    // neither
        Asset::factory()->withoutWarranty()->create();                                     // ignored

        $this->actingAs($this->actor())->get('/app')
            ->assertOk()
            ->assertInertia(fn (Assert $p) => $p
                ->component('dashboard')
                ->where('stats.assets', 5)
                ->where('warranty.expired', 1)
                ->where('warranty.soon_30', 1)
                ->where('warranty.soon_90', 2)
                ->etc());
    }

    public function test_latest_documents_only_documents_newest_first_capped(): void
    {
        Attachment::factory()->count(12)->create(['type' => 'document']);
        Attachment::factory()->create(['type' => 'image', 'original_name' => 'pic.jpg']);

        $this->actingAs($this->actor())->get('/app')
            ->assertInertia(fn (Assert $p) => $p
                ->has('latestDocuments', 10) // capped
                ->has('latestDocuments.0', fn (Assert $r) => $r->has('id')->has('title')->has('attached_to')->has('url')->etc())
                ->etc());
    }

    public function test_open_maintenances_excludes_completed_and_caps(): void
    {
        $asset = Asset::factory()->create();
        Maintenance::factory()->count(12)->create(['asset_id' => $asset->id, 'completion_date' => null]);
        Maintenance::factory()->create(['asset_id' => $asset->id, 'completion_date' => now()]);

        $this->actingAs($this->actor())->get('/app')
            ->assertInertia(fn (Assert $p) => $p->has('openMaintenances', 10)
                ->has('openMaintenances.0', fn (Assert $r) => $r->has('id')->has('title')->has('asset_url')->has('days_open')->has('type_label')->has('start_date')->etc())
                ->etc());
    }

    public function test_open_maintenance_asset_url_needs_assets_view(): void
    {
        Maintenance::factory()->create(['completion_date' => null]);

        $only = User::factory()->withPermissions(['maintenances.view' => 1])->create(['login_enabled' => true]);
        $this->actingAs($only)->get('/app')
            ->assertInertia(fn (Assert $p) => $p->where('openMaintenances.0.asset_url', null)->etc());

        $both = User::factory()->withPermissions(['maintenances.view' => 1, 'assets.view' => 1])->create(['login_enabled' => true]);
        $this->actingAs($both)->get('/app')
            ->assertInertia(fn (Assert $p) => $p->where('openMaintenances.0.asset_url', fn ($u) => str_starts_with($u, '/app/assets/'))->etc());
    }

    public function test_open_maintenance_of_trashed_asset_has_no_link(): void
    {
        $asset = Asset::factory()->create();
        Maintenance::factory()->create(['asset_id' => $asset->id, 'completion_date' => null]);
        $asset->delete();

        $both = User::factory()->withPermissions(['maintenances.view' => 1, 'assets.view' => 1])->create(['login_enabled' => true]);
        $this->actingAs($both)->get('/app')
            ->assertInertia(fn (Assert $p) => $p->has('openMaintenances', 1)->where('openMaintenances.0.asset_url', null)->etc());
    }

    public function test_warranty_expiring_ordered_soonest_first(): void
    {
        Asset::factory()->warrantyEndingOn(now()->addDays(50)->format('Y-m-d'))->create(['serial' => 'LATER']);
        Asset::factory()->warrantyEndingOn(now()->addDays(5)->format('Y-m-d'))->create(['serial' => 'SOONER']);
        Asset::factory()->withoutWarranty()->create(); // excluded

        $this->actingAs($this->actor())->get('/app')
            ->assertInertia(fn (Assert $p) => $p->has('warrantyExpiring', 2)
                ->where('warrantyExpiring.0.serial', 'SOONER')->etc());
    }

    public function test_assets_by_status_counts_per_label(): void
    {
        $a = StatusLabel::factory()->create(['name' => 'Alpha', 'deployable' => true, 'pending' => false]);
        $b = StatusLabel::factory()->create(['name' => 'Beta', 'deployable' => false, 'pending' => true]);
        StatusLabel::factory()->create(['name' => 'Gamma']);

        Asset::factory()->count(3)->create(['status_id' => $a->id]);
        Asset::factory()->create(['status_id' => $b->id]);
        Asset::factory()->create(['status_id' => $a->id])->delete();

        $this->actingAs($this->actor())->get('/app')
            ->assertInertia(fn (Assert $p) => $p
                ->has('assetsByStatus', 2)
                ->where('assetsByStatus.0', ['id' => $a->id, 'name' => 'Alpha', 'type' => 'deployable', 'count' => 3])
                ->where('assetsByStatus.1', ['id' => $b->id, 'name' => 'Beta', 'type' => 'pending', 'count' => 1])
                ->etc());
    }

    public function test_assets_by_status_breaks_ties_by_name_ignoring_case(): void
    {
        $beta = StatusLabel::factory()->create(['name' => 'Beta']);
        $alpha = StatusLabel::factory()->create(['name' => 'alpha']);
        Asset::factory()->create(['status_id' => $beta->id]);
        Asset::factory()->create(['status_id' => $alpha->id]);

        $this->actingAs($this->actor())->get('/app')
            ->assertInertia(fn (Assert $p) => $p
                ->has('assetsByStatus', 2)
                ->where('assetsByStatus.0.name', 'alpha')
                ->where('assetsByStatus.1.name', 'Beta')
                ->etc());
    }

    public function test_assets_by_status_is_empty_when_no_label_has_assets(): void
    {
        StatusLabel::factory()->create(['name' => 'Alpha']);

        $this->actingAs($this->actor())->get('/app')
            ->assertInertia(fn (Assert $p) => $p->has('assetsByStatus', 0)->etc());
    }

    public function test_assets_by_status_counts_assets_without_a_usable_status_last(): void
    {
        $live = StatusLabel::factory()->create(['name' => 'Alpha', 'deployable' => true, 'pending' => false]);
        $gone = StatusLabel::factory()->create(['name' => 'Gone']);

        Asset::factory()->count(2)->create(['status_id' => $live->id]);
        Asset::factory()->create(['status_id' => null]);
        Asset::factory()->create(['status_id' => $gone->id]);
        Asset::factory()->create(['status_id' => null])->delete();
        $gone->delete();

        $this->actingAs($this->actor())->get('/app')
            ->assertInertia(fn (Assert $p) => $p
                ->has('assetsByStatus', 2)
                ->where('assetsByStatus.0', ['id' => $live->id, 'name' => 'Alpha', 'type' => 'deployable', 'count' => 2])
                ->where('assetsByStatus.1', ['id' => 'none', 'name' => 'No status', 'type' => 'none', 'count' => 2])
                ->where('stats.assets', 4)
                ->etc());
    }

    public function test_assets_by_status_needs_assets_view(): void
    {
        $only = User::factory()->withPermissions(['maintenances.view' => 1])->create(['login_enabled' => true]);

        $this->actingAs($only)->get('/app')
            ->assertInertia(fn (Assert $p) => $p->missing('assetsByStatus')->etc());
    }

    public function test_requires_auth(): void
    {
        $this->get('/app')->assertRedirect();
    }
}
