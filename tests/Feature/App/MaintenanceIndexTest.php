<?php

namespace Tests\Feature\App;

use App\Models\Asset;
use App\Models\Maintenance;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class MaintenanceIndexTest extends TestCase
{
    use RefreshDatabase;

    private function viewer(array $extra = []): User
    {
        return User::factory()->withPermissions(['maintenances.view' => 1, ...$extra])->create(['login_enabled' => true]);
    }

    private function titles(array $query, ?User $user = null): array
    {
        $titles = [];
        $this->actingAs($user ?? $this->viewer())->get('/app/maintenances?'.http_build_query($query))
            ->assertOk()
            ->assertInertia(function (Assert $p) use (&$titles) {
                $titles = collect($p->toArray()['props']['maintenances']['data'])->pluck('title')->all();
            });

        return $titles;
    }

    public function test_lists_with_filters(): void
    {
        $supplier = Supplier::factory()->create();
        $asset = Asset::factory()->create(['name' => 'Zebra Printer', 'asset_tag' => 'TAG-77', 'serial' => 'SER-9']);
        Maintenance::factory()->create(['title' => 'A', 'type' => 'repair', 'supplier_id' => $supplier->id, 'start_date' => '2026-01-10', 'completion_date' => '2026-01-12', 'asset_id' => $asset->id]);
        Maintenance::factory()->create(['title' => 'B', 'type' => 'upgrade', 'start_date' => '2026-02-10', 'completion_date' => null]);
        Maintenance::factory()->create(['title' => 'Quarterly check', 'type' => 'inspection', 'start_date' => '2026-03-10', 'completion_date' => null]);

        $this->assertEqualsCanonicalizing(['A', 'B', 'Quarterly check'], $this->titles([]));
        $this->assertSame(['A'], $this->titles(['filter' => ['type' => 'repair']]));
        $this->assertSame(['A'], $this->titles(['filter' => ['supplier_id' => $supplier->id]]));
        $this->assertSame(['A'], $this->titles(['filter' => ['status' => 'completed']]));
        $this->assertEqualsCanonicalizing(['B', 'Quarterly check'], $this->titles(['filter' => ['status' => 'open']]));
        $this->assertSame(['B'], $this->titles(['filter' => ['start_from' => '2026-02-10', 'start_to' => '2026-02-10']]));
        $this->assertEqualsCanonicalizing(['B', 'Quarterly check'], $this->titles(['filter' => ['start_from' => '2026-02-10']]));
        $this->assertSame(['A'], $this->titles(['filter' => ['start_to' => '2026-01-10']]));

        $this->assertSame(['Quarterly check'], $this->titles(['search' => 'quarterly']));
        $this->assertSame(['A'], $this->titles(['search' => 'zebra']));
        $this->assertSame(['A'], $this->titles(['search' => 'TAG-77']));
        $this->assertSame(['A'], $this->titles(['search' => 'SER-9']));
        $this->assertSame([], $this->titles(['search' => 'nothing-matches']));
    }

    public function test_total_cost_covers_all_filtered_rows(): void
    {
        Maintenance::factory()->count(15)->create(['cost' => '10.00', 'type' => 'repair']);
        Maintenance::factory()->count(5)->create(['cost' => '10.00', 'type' => 'upgrade']);

        $this->actingAs($this->viewer())->get('/app/maintenances?perPage=15')
            ->assertInertia(fn (Assert $p) => $p->component('maintenances/index')
                ->has('maintenances.data', 15)->where('maintenances.meta.total', 20)->where('totalCost', '200.00'));
        $this->actingAs($this->viewer())->get('/app/maintenances?filter[type]=upgrade&perPage=15')
            ->assertInertia(fn (Assert $p) => $p->has('maintenances.data', 5)->where('totalCost', '50.00'));
    }

    public function test_sorting(): void
    {
        $s1 = Supplier::factory()->create(['name' => 'Alpha']);
        $s2 = Supplier::factory()->create(['name' => 'Beta']);
        Maintenance::factory()->create(['title' => 'Low', 'cost' => '5.00', 'start_date' => '2026-01-01', 'supplier_id' => $s2->id, 'asset_id' => Asset::factory()->create(['name' => 'Y'])->id]);
        Maintenance::factory()->create(['title' => 'High', 'cost' => '50.00', 'start_date' => '2026-03-01', 'supplier_id' => $s1->id, 'asset_id' => Asset::factory()->create(['name' => 'X'])->id]);
        Maintenance::factory()->create(['title' => 'Mid', 'cost' => '20.00', 'start_date' => '2026-02-01', 'supplier_id' => null, 'asset_id' => Asset::factory()->create(['name' => 'Z'])->id]);

        $this->assertSame(['High', 'Mid', 'Low'], $this->titles(['sort' => '-cost']));
        $this->assertSame(['Low', 'Mid', 'High'], $this->titles(['sort' => 'start_date']));
        $this->assertSame(['High', 'Mid', 'Low'], $this->titles([]), 'defaults to newest start date first');
        $this->assertSame(['High', 'Low', 'Mid'], $this->titles(['sort' => 'asset_name']));
        $this->assertSame(['Mid', 'High', 'Low'], $this->titles(['sort' => 'supplier_name']));
        $this->assertSame(['High', 'Low', 'Mid'], $this->titles(['sort' => 'title']));
        $this->assertCount(3, $this->titles(['sort' => 'bogus;drop']));
    }

    public function test_asset_link_needs_assets_view(): void
    {
        $m = Maintenance::factory()->create();

        $this->actingAs($this->viewer())->get('/app/maintenances')
            ->assertOk()
            ->assertInertia(fn (Assert $p) => $p->where('maintenances.data.0.asset_url', null)
                ->missing('maintenanceTypeOptions')->missing('supplierOptions'));
        $this->actingAs($this->viewer(['assets.view' => 1]))->get('/app/maintenances')
            ->assertInertia(fn (Assert $p) => $p->where('maintenances.data.0.asset_url', "/app/assets/{$m->asset_id}"));
    }

    public function test_form_options_need_create_or_edit(): void
    {
        $this->actingAs($this->viewer(['maintenances.edit' => 1]))->get('/app/maintenances')
            ->assertInertia(fn (Assert $p) => $p->has('maintenanceTypeOptions', 8)->has('supplierOptions'));
    }

    public function test_filter_options_include_trashed_suppliers_with_maintenances(): void
    {
        $used = Supplier::factory()->create(['name' => 'Gone']);
        Maintenance::factory()->create(['supplier_id' => $used->id]);
        $used->delete();
        Supplier::factory()->create(['name' => 'Unused gone'])->delete();
        Supplier::factory()->create(['name' => 'Active']);

        $this->actingAs($this->viewer())->get('/app/maintenances')
            ->assertInertia(fn (Assert $p) => $p->has('filterOptions.types', 8)
                ->has('filterOptions.suppliers', 2)->where('filterOptions.suppliers.0.label', 'Active')
                ->where('filterOptions.suppliers.1.label', 'Gone'));
    }

    public function test_asset_options_only_with_create(): void
    {
        $normal = Asset::factory()->create(['name' => 'Beta', 'asset_tag' => 'T2']);
        $archived = Asset::factory()->create(['name' => 'Alpha', 'asset_tag' => 'T1', 'archived' => true]);
        Asset::factory()->create(['name' => 'Deleted'])->delete();

        $this->actingAs($this->viewer(['maintenances.create' => 1]))->get('/app/maintenances')
            ->assertInertia(fn (Assert $p) => $p->missing('assetOptions')
                ->reloadOnly('assetOptions', fn (Assert $r) => $r->has('assetOptions', 2)
                    ->where('assetOptions.0', ['value' => $archived->id, 'label' => 'Alpha (T1)'])
                    ->where('assetOptions.1', ['value' => $normal->id, 'label' => 'Beta (T2)'])));
        $this->actingAs($this->viewer())->get('/app/maintenances')
            ->assertInertia(fn (Assert $p) => $p->reloadOnly('assetOptions', fn (Assert $r) => $r->where('assetOptions', null)));
    }

    public function test_requires_view_permission(): void
    {
        $this->actingAs(User::factory()->withPermissions(['assets.view' => 1])->create(['login_enabled' => true]))
            ->get('/app/maintenances')->assertForbidden();
    }
}
