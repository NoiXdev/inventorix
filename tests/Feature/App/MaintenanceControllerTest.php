<?php

namespace Tests\Feature\App;

use App\Enums\MaintenanceType;
use App\Http\Controllers\App\MaintenanceController;
use App\Models\Asset;
use App\Models\Maintenance;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MaintenanceControllerTest extends TestCase
{
    use RefreshDatabase;

    private function actor(): User
    {
        return User::factory()->superuser()->create(['login_enabled' => true]);
    }

    private function payload(Asset $asset, array $overrides = []): array
    {
        return [
            'asset_id' => $asset->id, 'type' => 'repair', 'title' => 'Display replaced',
            'start_date' => '2026-12-01', 'completion_date' => null, 'is_warranty' => true,
            'cost' => '149.90', 'notes' => 'x', ...$overrides,
        ];
    }

    public function test_store_creates_maintenance_with_creator(): void
    {
        $asset = Asset::factory()->create();
        $supplier = Supplier::factory()->create();
        $user = User::factory()->withPermissions(['maintenances.create' => 1])->create(['login_enabled' => true]);

        $this->actingAs($user)->post('/app/maintenances', $this->payload($asset, ['supplier_id' => $supplier->id]))
            ->assertRedirect()->assertSessionHas('success', 'Maintenance created.');

        $m = Maintenance::where('title', 'Display replaced')->firstOrFail();
        $this->assertSame($asset->id, $m->asset_id);
        $this->assertSame($supplier->id, $m->supplier_id);
        $this->assertSame(MaintenanceType::REPAIR, $m->type);
        $this->assertSame('2026-12-01', $m->start_date->format('Y-m-d'));
        $this->assertNull($m->completion_date);
        $this->assertTrue($m->is_warranty);
        $this->assertSame('149.90', $m->cost);
        $this->assertSame('x', $m->notes);
        $this->assertSame($user->id, $m->created_by);
    }

    public function test_store_validation(): void
    {
        $asset = Asset::factory()->create();
        $gone = Asset::factory()->create();
        $gone->delete();
        $actor = $this->actor();

        $this->actingAs($actor)->post('/app/maintenances', ['asset_id' => $asset->id])
            ->assertSessionHasErrors(['title', 'type', 'start_date']);
        $this->actingAs($actor)->post('/app/maintenances', $this->payload($asset, ['completion_date' => '2026-11-30']))
            ->assertSessionHasErrors('completion_date');
        $this->actingAs($actor)->post('/app/maintenances', $this->payload($asset, ['cost' => '-1']))
            ->assertSessionHasErrors('cost');
        $this->actingAs($actor)->post('/app/maintenances', $this->payload($gone))
            ->assertSessionHasErrors('asset_id');
        $this->actingAs($actor)->post('/app/maintenances', $this->payload($asset, ['type' => 'nonsense']))
            ->assertSessionHasErrors('type');
        $this->assertSame(0, Maintenance::count());
    }

    public function test_update_does_not_move_asset(): void
    {
        $asset = Asset::factory()->create();
        $other = Asset::factory()->create();
        $m = Maintenance::factory()->create(['asset_id' => $asset->id, 'title' => 'Old']);

        $this->actingAs($this->actor())->put("/app/maintenances/{$m->id}", $this->payload($other, ['title' => 'New']))
            ->assertRedirect()->assertSessionHas('success', 'Maintenance updated.');

        $m->refresh();
        $this->assertSame($asset->id, $m->asset_id);
        $this->assertSame('New', $m->title);
        $this->assertSame('149.90', $m->cost);
    }

    public function test_destroy_deletes(): void
    {
        $m = Maintenance::factory()->create();

        $this->actingAs($this->actor())->delete("/app/maintenances/{$m->id}")
            ->assertRedirect()->assertSessionHas('success', 'Maintenance deleted.');
        $this->assertNull(Maintenance::find($m->id));
    }

    public function test_complete_sets_today_and_reopen_clears(): void
    {
        $m = Maintenance::factory()->create(['start_date' => now()->subDays(2)->toDateString(), 'completion_date' => null]);
        $actor = $this->actor();

        $this->actingAs($actor)->post("/app/maintenances/{$m->id}/complete")
            ->assertRedirect()->assertSessionHas('success', 'Maintenance completed.');
        $this->assertSame(now()->toDateString(), $m->fresh()->completion_date->toDateString());

        $this->actingAs($actor)->post("/app/maintenances/{$m->id}/reopen")
            ->assertRedirect()->assertSessionHas('success', 'Maintenance reopened.');
        $this->assertNull($m->fresh()->completion_date);
    }

    public function test_complete_keeps_existing_completion_date(): void
    {
        $m = Maintenance::factory()->create(['start_date' => '2026-01-01', 'completion_date' => '2026-01-10']);

        $this->actingAs($this->actor())->post("/app/maintenances/{$m->id}/complete")->assertRedirect();
        $this->assertSame('2026-01-10', $m->fresh()->completion_date->toDateString());
    }

    public function test_complete_refuses_future_start(): void
    {
        $m = Maintenance::factory()->create(['start_date' => now()->addDays(3)->toDateString(), 'completion_date' => null]);

        $this->actingAs($this->actor())->post("/app/maintenances/{$m->id}/complete")
            ->assertSessionHasErrors('completion_date');
        $this->assertNull($m->fresh()->completion_date);
    }

    public function test_each_route_requires_its_permission(): void
    {
        $m = Maintenance::factory()->create();
        $asset = Asset::factory()->create();
        $user = User::factory()->create(['login_enabled' => true]);

        $this->actingAs($user)->post('/app/maintenances', $this->payload($asset))->assertForbidden();
        $this->actingAs($user)->put("/app/maintenances/{$m->id}", $this->payload($asset))->assertForbidden();
        $this->actingAs($user)->delete("/app/maintenances/{$m->id}")->assertForbidden();
        $this->actingAs($user)->post("/app/maintenances/{$m->id}/complete")->assertForbidden();
        $this->actingAs($user)->post("/app/maintenances/{$m->id}/reopen")->assertForbidden();
        $this->assertNotNull(Maintenance::find($m->id));
    }

    public function test_soft_deleted_supplier_still_named_in_row(): void
    {
        $supplier = Supplier::factory()->create(['name' => 'Gone GmbH']);
        $m = Maintenance::factory()->create(['supplier_id' => $supplier->id]);
        $supplier->delete();

        $this->assertSame('Gone GmbH', $m->fresh()->toRow(true)['supplier_name']);

        $actor = $this->actor();
        $this->actingAs($actor)->put("/app/maintenances/{$m->id}", $this->payload($m->asset, ['supplier_id' => $supplier->id, 'title' => 'Kept']))
            ->assertSessionHasNoErrors();
        $this->assertSame('Kept', $m->fresh()->title);

        // A different deleted supplier is still refused.
        $other = Supplier::factory()->create();
        $other->delete();
        $this->actingAs($actor)->put("/app/maintenances/{$m->id}", $this->payload($m->asset, ['supplier_id' => $other->id]))
            ->assertSessionHasErrors('supplier_id');
    }

    public function test_form_options_list_types_and_live_suppliers_by_name(): void
    {
        Supplier::factory()->create(['name' => 'Zeta']);
        Supplier::factory()->create(['name' => 'Alpha']);
        Supplier::factory()->create(['name' => 'Deleted'])->delete();

        $options = MaintenanceController::formOptions();

        $this->assertCount(8, $options['maintenanceTypeOptions']);
        $this->assertSame(['value' => 'maintenance', 'label' => 'Maintenance'], $options['maintenanceTypeOptions'][0]);
        $this->assertSame(['Alpha', 'Zeta'], array_column($options['supplierOptions'], 'label'));
    }

    public function test_row_shape_and_duration(): void
    {
        $m = Maintenance::factory()->create([
            'start_date' => '2026-06-01', 'completion_date' => '2026-06-11', 'type' => 'upgrade', 'cost' => '5',
        ]);
        $row = $m->fresh()->load('asset')->toRow(false);

        $this->assertSame(10, $row['days']);
        $this->assertSame('completed', $row['status']);
        $this->assertSame('Upgrade', $row['type_label']);
        $this->assertSame('5.00', $row['cost']);
        $this->assertNull($row['asset_url']);
        $this->assertSame("/app/assets/{$m->asset_id}", $m->toRow(true)['asset_url']);

        $future = Maintenance::factory()->create(['start_date' => now()->addDays(5)->toDateString()]);
        $this->assertSame(0, $future->durationDays());
    }
}
