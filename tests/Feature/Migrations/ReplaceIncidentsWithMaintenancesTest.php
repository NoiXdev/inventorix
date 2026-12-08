<?php

namespace Tests\Feature\Migrations;

use App\Models\Asset;
use App\Models\Maintenance;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Tests\TestCase;

class ReplaceIncidentsWithMaintenancesTest extends TestCase
{
    use RefreshDatabase;

    private object $migration;

    protected function setUp(): void
    {
        parent::setUp();

        $this->migration = require database_path('migrations/2026_12_04_000000_replace_incidents_with_maintenances.php');
        // Back to the pre-migration schema, then each test seeds old-style data and runs up().
        $this->migration->down();
    }

    private function incident(Asset $asset, array $attributes = []): int
    {
        return DB::table('incidents')->insertGetId($attributes + [
            'asset_id' => $asset->id,
            'title' => 'Screen cracked',
            'notes' => 'dropped',
            'open_date' => '2026-06-30 13:00:00',
            'closed_date' => null,
            'created_at' => '2026-06-30 13:05:00',
            'updated_at' => '2026-07-01 08:00:00',
        ]);
    }

    private function group(array $permissions): string
    {
        $id = (string) Str::uuid();
        DB::table('groups')->insert(['id' => $id, 'name' => 'G '.$id, 'permissions' => json_encode($permissions), 'created_at' => now(), 'updated_at' => now()]);

        return $id;
    }

    private function permissionsOf(string $table, string $id): array
    {
        return json_decode(DB::table($table)->where('id', $id)->value('permissions'), true);
    }

    public function test_copies_every_incident_as_repair(): void
    {
        $asset = Asset::factory()->create();
        $this->incident($asset, ['closed_date' => '2026-07-20 00:00:00']);
        $this->incident($asset, ['title' => 'Still open', 'notes' => null]);

        $this->migration->up();

        $rows = DB::table('maintenances')->orderBy('title')->get();
        $this->assertCount(2, $rows);

        $closed = $rows->firstWhere('title', 'Screen cracked');
        $this->assertSame('repair', $closed->type);
        $this->assertSame('dropped', $closed->notes);
        $this->assertSame('2026-06-30', $closed->start_date);
        $this->assertSame('2026-07-20', $closed->completion_date);
        $this->assertNull($closed->cost);
        $this->assertEquals(0, $closed->is_warranty);
        $this->assertSame('2026-06-30 13:05:00', $closed->created_at);
        $this->assertTrue(Str::isUuid($closed->id));

        $open = $rows->firstWhere('title', 'Still open');
        $this->assertNull($open->completion_date);
        $this->assertNull($open->notes);

        $this->assertFalse(Schema::hasTable('incidents'));
    }

    public function test_repoints_activity_rows(): void
    {
        $asset = Asset::factory()->create();
        $incidentId = $this->incident($asset);
        $activityId = DB::table('activity_log')->insertGetId([
            'log_name' => 'incident',
            'description' => 'updated',
            'subject_type' => 'App\\Models\\Incident',
            'subject_id' => (string) $incidentId,
            'attribute_changes' => json_encode(['attributes' => ['open_date' => '2026-06-30', 'closed_date' => null], 'old' => ['open_date' => '2026-06-29']]),
            'created_at' => now(), 'updated_at' => now(),
        ]);

        $this->migration->up();

        $row = DB::table('activity_log')->find($activityId);
        $this->assertSame(Maintenance::class, $row->subject_type);
        $this->assertSame(DB::table('maintenances')->value('id'), $row->subject_id);
        $this->assertSame('maintenance', $row->log_name);
        $this->assertSame(
            ['attributes' => ['start_date' => '2026-06-30', 'completion_date' => null], 'old' => ['start_date' => '2026-06-29']],
            json_decode($row->attribute_changes, true),
        );
    }

    public function test_renames_group_and_user_permissions_keeping_values(): void
    {
        $a = $this->group(['incidents.view' => 1, 'incidents.edit' => -1, 'assets.view' => 1]);
        $b = $this->group(['assets.view' => 1]);
        $user = User::factory()->withPermissions(['incidents.delete' => 1, 'assets.view' => 1])->create();

        $this->migration->up();

        $this->assertSame(['maintenances.view' => 1, 'maintenances.edit' => -1, 'assets.view' => 1], $this->permissionsOf('groups', $a));
        $this->assertSame(['assets.view' => 1], $this->permissionsOf('groups', $b));
        $this->assertSame(['maintenances.delete' => 1, 'assets.view' => 1], $this->permissionsOf('users', $user->id));
    }

    public function test_down_restores_incidents(): void
    {
        $asset = Asset::factory()->create();
        $this->migration->up();

        $group = $this->group(['maintenances.view' => 1]);
        $id = (string) Str::uuid();
        DB::table('maintenances')->insert([
            'id' => $id, 'asset_id' => $asset->id, 'type' => 'upgrade', 'title' => 'More RAM', 'notes' => 'n',
            'start_date' => '2026-05-01', 'completion_date' => '2026-05-03', 'is_warranty' => true, 'cost' => '12.50',
            'created_at' => now(), 'updated_at' => now(),
        ]);
        $activity = DB::table('activity_log')->insertGetId([
            'log_name' => 'maintenance', 'description' => 'updated', 'subject_type' => Maintenance::class, 'subject_id' => $id,
            'attribute_changes' => json_encode(['attributes' => ['start_date' => '2026-05-01']]),
            'created_at' => now(), 'updated_at' => now(),
        ]);

        $this->migration->down();

        $incident = DB::table('incidents')->first();
        $this->assertSame('More RAM', $incident->title);
        $this->assertSame('2026-05-01 00:00:00', $incident->open_date);
        $this->assertSame('2026-05-03 00:00:00', $incident->closed_date);
        $this->assertFalse(Schema::hasTable('maintenances'));
        $this->assertSame(['incidents.view' => 1], $this->permissionsOf('groups', $group));

        $row = DB::table('activity_log')->find($activity);
        $this->assertSame('App\\Models\\Incident', $row->subject_type);
        $this->assertSame((string) $incident->id, $row->subject_id);
        $this->assertSame('incident', $row->log_name);
        $this->assertSame(['attributes' => ['open_date' => '2026-05-01']], json_decode($row->attribute_changes, true));
    }
}
