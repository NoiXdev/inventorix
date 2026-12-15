<?php

namespace Tests\Feature\App\Reports;

use App\Enums\HandoverType;
use App\Models\Asset;
use App\Models\AssetModel;
use App\Models\Handover;
use App\Models\Maintenance;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class HistoryReportsTest extends TestCase
{
    use RefreshDatabase;

    private function actor(): User
    {
        return User::factory()->superuser()->create(['login_enabled' => true]);
    }

    public function test_registry_exposes_all_eight(): void
    {
        $this->actingAs($this->actor())->get('/app/reports')
            ->assertInertia(fn (Assert $p) => $p->has('reports', 8)->etc());
    }

    public function test_maintenance_history_status_filter(): void
    {
        $asset = Asset::factory()->create();
        Maintenance::factory()->create(['asset_id' => $asset->id, 'completion_date' => null]);
        Maintenance::factory()->create(['asset_id' => $asset->id, 'completion_date' => now()]);

        $this->actingAs($this->actor())->get('/app/reports/maintenance_history?filters[status]=open')
            ->assertInertia(fn (Assert $p) => $p->has('rows', 1)->etc());
    }

    public function test_maintenance_history_date_range(): void
    {
        $asset = Asset::factory()->create();
        Maintenance::factory()->create(['asset_id' => $asset->id, 'start_date' => now()->subDays(2)]);
        Maintenance::factory()->create(['asset_id' => $asset->id, 'start_date' => now()->subDays(30)]);

        $this->actingAs($this->actor())
            ->get('/app/reports/maintenance_history?filters[from]='.now()->subDays(5)->format('Y-m-d'))
            ->assertInertia(fn (Assert $p) => $p->has('rows', 1)->etc());
    }

    public function test_maintenance_history_shows_cost_and_filters_by_type_and_supplier(): void
    {
        $asset = Asset::factory()->create();
        $supplier = Supplier::factory()->create();
        Maintenance::factory()->create(['asset_id' => $asset->id, 'type' => 'repair', 'cost' => '149.90', 'is_warranty' => true, 'supplier_id' => $supplier->id]);
        Maintenance::factory()->create(['asset_id' => $asset->id, 'type' => 'upgrade', 'cost' => '5.00']);

        $actor = $this->actor();
        $this->actingAs($actor)->get('/app/reports/maintenance_history?filters[type]=repair')
            ->assertInertia(fn (Assert $p) => $p->has('rows', 1)
                ->where('rows.0.3', 'Repair')->where('rows.0.7', 'Yes')->where('rows.0.8', '149.90')->etc());
        $this->actingAs($actor)->get('/app/reports/maintenance_history?filters[supplier]='.$supplier->id)
            ->assertInertia(fn (Assert $p) => $p->has('rows', 1)->etc());
        $this->actingAs($actor)->get('/app/reports/maintenance_history?filters[status]=completed')
            ->assertInertia(fn (Assert $p) => $p->has('rows', 0)->etc());
    }

    public function test_maintenance_history_asset_column_falls_back_name_model_serial(): void
    {
        $model = AssetModel::factory()->create(['name' => 'Model X']);
        $named = Asset::factory()->create(['name' => 'Named', 'model_id' => $model->id]);
        $viaModel = Asset::factory()->create(['name' => null, 'model_id' => $model->id]);
        $viaSerial = Asset::factory()->create(['name' => null, 'serial' => 'SER-1', 'model_id' => null]);
        foreach ([[$named, '2026-03-01'], [$viaModel, '2026-02-01'], [$viaSerial, '2026-01-01']] as [$asset, $date]) {
            Maintenance::factory()->create(['asset_id' => $asset->id, 'start_date' => $date]);
        }

        $this->actingAs($this->actor())->get('/app/reports/maintenance_history')
            ->assertInertia(fn (Assert $p) => $p->where('rows.0.0', 'Named')->where('rows.1.0', 'Model X')->where('rows.2.0', 'SER-1')->etc());
    }

    public function test_handover_history_type_filter(): void
    {
        Handover::factory()->create(['type' => HandoverType::ISSUE->value]);
        Handover::factory()->create(['type' => HandoverType::RETURN_->value]);

        $this->actingAs($this->actor())
            ->get('/app/reports/handover_history?filters[type][]='.HandoverType::ISSUE->value)
            ->assertInertia(fn (Assert $p) => $p->has('rows', 1)->etc());
    }
}
