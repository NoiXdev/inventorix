<?php

namespace Tests\Feature\Import;

use App\Models\Location;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\MakesSpreadsheets;
use Tests\TestCase;

class LocationImporterTest extends TestCase
{
    use MakesSpreadsheets;
    use RefreshDatabase;

    private function actor(array $permissions = ['import' => 1, 'locations.create' => 1, 'locations.view' => 1]): User
    {
        return User::factory()->withPermissions($permissions)->create(['login_enabled' => true]);
    }

    private function upload(array $rows, ?User $actor = null)
    {
        $header = ['name', 'parent', 'zip', 'country', 'manager_email'];

        return $this->actingAs($actor ?? $this->actor())->from('/app/locations')
            ->post('/app/locations/import', ['file' => $this->xlsx([$header, ...$rows])]);
    }

    public function test_creates_locations_and_links_a_parent_defined_later(): void
    {
        $this->upload([
            ['Room 1', 'HQ', '01234', 'de', ''],
            ['HQ', '', '', '', ''],
        ])->assertSessionHas('importResult', fn ($r) => $r['imported'] === 2 && $r['failed'] === [] && $r['warnings'] === []);

        $room = Location::where('name', 'Room 1')->sole();
        $this->assertSame(Location::where('name', 'HQ')->value('id'), $room->parent_id);
        $this->assertSame('01234', $room->zip);
        $this->assertSame('DE', $room->country);
    }

    public function test_unknown_parent_and_manager_warn_but_keep_the_row(): void
    {
        $manager = User::factory()->create(['email' => 'boss@example.com']);

        $this->upload([
            ['Lone', 'Nowhere', '', '', 'boss@example.com'],
            ['Other', '', '', '', 'ghost@example.com'],
        ])->assertSessionHas('importResult', fn ($r) => $r['imported'] === 2 && $r['failed'] === []
            && $r['warnings'] === [
                ['row' => 2, 'message' => 'parent Nowhere not found, left empty'],
                ['row' => 3, 'message' => 'manager ghost@example.com not found, left empty'],
            ]);

        $this->assertSame($manager->id, Location::where('name', 'Lone')->value('manager_id'));
        $this->assertNull(Location::where('name', 'Lone')->value('parent_id'));
    }

    public function test_duplicates_fail_by_name_and_parent(): void
    {
        $a = Location::create(['name' => 'Site A']);
        Location::create(['name' => 'Old', 'parent_id' => $a->id])->delete();

        $this->upload([
            ['site a', '', '', '', ''],        // existing root
            ['Site B', '', '', '', ''],
            ['Room', 'Site A', '', '', ''],
            ['Room', 'Site B', '', '', ''],     // same name, other parent: allowed
            ['room', 'site a', '', '', ''],     // in-file duplicate
            ['Old', 'Site A', '', '', ''],      // soft-deleted duplicate
        ])->assertSessionHas('importResult', fn ($r) => $r['imported'] === 3
            && collect($r['failed'])->pluck('row')->all() === [2, 6, 7]);

        $this->assertSame(2, Location::where('name', 'Room')->count());
        $this->assertEqualsCanonicalizing(
            [Location::where('name', 'Site A')->value('id'), Location::where('name', 'Site B')->value('id')],
            Location::where('name', 'Room')->pluck('parent_id')->all(),
        );
    }

    public function test_a_child_row_fails_when_a_root_of_that_name_exists_with_an_accurate_message(): void
    {
        Location::create(['name' => 'Store']);

        $this->upload([['store', 'Site A', '', '', '']])
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 0 && $r['failed'] === [
                ['row' => 2, 'message' => 'A location named store already exists (under Site A or without a parent).'],
            ]);
        $this->assertSame(1, Location::where('name', 'Store')->count());
    }

    public function test_invalid_country_fails_and_missing_name_fails(): void
    {
        $this->upload([['X', '', '', 'Narnia', ''], ['', '', '123', '', '']])
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 0 && collect($r['failed'])->pluck('row')->all() === [2, 3]);
        $this->assertSame(0, Location::count());
    }

    public function test_reimport_doubles_nothing(): void
    {
        $rows = [['Room 1', 'HQ', '', '', ''], ['HQ', '', '', '', '']];
        $actor = $this->actor();
        $this->upload($rows, $actor);
        $this->assertSame(2, Location::count());

        $this->upload($rows, $actor)->assertSessionHas('importResult', fn ($r) => $r['imported'] === 0 && count($r['failed']) === 2);
        $this->assertSame(2, Location::count());
    }

    public function test_parent_cannot_loop(): void
    {
        $rows = [['A', 'B', '', '', ''], ['B', 'A', '', '', '']];
        $actor = $this->actor();
        $this->upload($rows, $actor)
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 2
                && $r['warnings'] === [['row' => 3, 'message' => 'parent A would put the location inside itself, left empty']]);

        $this->assertSame(Location::where('name', 'B')->value('id'), Location::where('name', 'A')->value('parent_id'));
        $this->assertNull(Location::where('name', 'B')->value('parent_id'));

        $this->upload($rows, $actor)->assertSessionHas('importResult', fn ($r) => $r['imported'] === 0 && count($r['failed']) === 2);
        $this->assertSame(2, Location::count());
    }

    public function test_reimport_does_not_double_a_row_whose_parent_was_not_found(): void
    {
        $actor = $this->actor();
        $this->upload([['Room', 'Nowhere', '', '', '']], $actor);
        $this->assertNull(Location::where('name', 'Room')->value('parent_id'));

        $this->upload([['Nowhere', '', '', '', ''], ['Room', 'Nowhere', '', '', '']], $actor)
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 1 && collect($r['failed'])->pluck('row')->all() === [3]);
        $this->assertSame(1, Location::where('name', 'Room')->count());
    }

    public function test_a_parent_name_matching_two_locations_fails_and_a_path_resolves(): void
    {
        $site = Location::create(['name' => 'Site']);
        $old = Location::create(['name' => 'Main', 'parent_id' => $site->id]);

        $this->upload([
            ['Hall', 'Main', '', '', ''],           // DB Main + the Main of row 4: ambiguous
            ['Hall 2', 'Site / Main', '', '', ''],  // a path names the existing one
            ['Main', '', '', '', ''],
        ])->assertSessionHas('importResult', fn ($r) => $r['imported'] === 2 && $r['warnings'] === []
            && $r['failed'] === [['row' => 2, 'message' => "Parent Main is ambiguous (2 matches); write it as a path like 'Site / Main'."]]);

        $this->assertSame($old->id, Location::where('name', 'Hall 2')->value('parent_id'));
        $this->assertNull(Location::where('name', 'Hall')->first());
    }

    public function test_a_parent_name_made_ambiguous_by_rows_of_the_file_fails(): void
    {
        $this->upload([
            ['HQ', '', '', '', ''],
            ['Branch', '', '', '', ''],
            ['Lager', 'HQ', '', '', ''],
            ['Lager', 'Branch', '', '', ''],
            ['Regal', 'Lager', '', '', ''],          // two Lagers in this file
            ['Regal', 'HQ / Lager', '', '', ''],     // path through rows of this file
        ])->assertSessionHas('importResult', fn ($r) => $r['imported'] === 5 && $r['warnings'] === []
            && collect($r['failed'])->pluck('row')->all() === [6]
            && str_starts_with($r['failed'][0]['message'], 'Parent Lager is ambiguous (2 matches)'));

        $hqLager = Location::where('name', 'Lager')->where('parent_id', Location::where('name', 'HQ')->value('id'))->sole();
        $this->assertSame($hqLager->id, Location::where('name', 'Regal')->value('parent_id'));
    }

    public function test_a_path_parent_through_a_row_defined_later_is_linked(): void
    {
        $this->upload([
            ['Regal', 'HQ / Lager', '', '', ''],
            ['Lager', 'HQ', '', '', ''],
            ['HQ', '', '', '', ''],
        ])->assertSessionHas('importResult', fn ($r) => $r['imported'] === 3 && $r['warnings'] === []);

        $this->assertSame(Location::where('name', 'Lager')->value('id'), Location::where('name', 'Regal')->value('parent_id'));
    }

    public function test_a_path_parent_that_becomes_ambiguous_once_all_rows_are_linked_is_reset(): void
    {
        foreach ([
            [['Nord', ''], ['Süd', ''], ['Werk 1', 'Nord'], ['Lager', 'Nord / Werk 1'], ['Regal', 'Werk 1 / Lager'], ['Werk 1', 'Süd'], ['Lager', 'Süd / Werk 1']],
            [['Süd', ''], ['Nord', ''], ['Werk 1', 'Süd'], ['Lager', 'Süd / Werk 1'], ['Regal', 'Werk 1 / Lager'], ['Werk 1', 'Nord'], ['Lager', 'Nord / Werk 1']],
        ] as $order) {
            Location::query()->forceDelete();

            $this->upload(array_map(fn (array $r) => [$r[0], $r[1], '', '', ''], $order))
                ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 7 && $r['failed'] === []
                    && in_array($r['warnings'], [
                        [['row' => 6, 'message' => "parent Werk 1 / Lager is ambiguous (2 matches); write it as a path like 'Nord / Werk 1 / Lager', left empty"]],
                        [['row' => 6, 'message' => "parent Werk 1 / Lager is ambiguous (2 matches); write it as a path like 'Süd / Werk 1 / Lager', left empty"]],
                    ], true));

            $this->assertNull(Location::where('name', 'Regal')->value('parent_id'));
            foreach (['Nord', 'Süd'] as $root) {
                $rootId = Location::where('name', $root)->value('id');
                $werk = Location::where('name', 'Werk 1')->where('parent_id', $rootId)->sole();
                $this->assertSame(1, Location::where('name', 'Lager')->where('parent_id', $werk->id)->count());
            }
        }
    }

    public function test_path_parsing_in_the_parent_column(): void
    {
        $this->upload([
            ['HQ', '', '', '', ''],
            ['Lager', 'HQ', '', '', ''],
            ['Regal', 'HQ › Lager', '', '', ''],      // UI separator
            ['Raum', 'Haus / Flur', '', '', ''],      // literal name defined later in the file
            ['Haus / Flur', '', '', '', ''],
            ['Kaputt', 'Gebäude A /', '', '', ''],    // empty segment
            ['Auch kaputt', '/ Lager', '', '', ''],
        ])->assertSessionHas('importResult', fn ($r) => $r['imported'] === 5 && $r['warnings'] === []
            && $r['failed'] === [
                ['row' => 7, 'message' => 'Invalid location path in parent: empty segment.'],
                ['row' => 8, 'message' => 'Invalid location path in parent: empty segment.'],
            ]);

        $this->assertSame(Location::where('name', 'Lager')->value('id'), Location::where('name', 'Regal')->value('parent_id'));
        $this->assertSame(Location::where('name', 'Haus / Flur')->value('id'), Location::where('name', 'Raum')->value('parent_id'));
        $this->assertSame(0, Location::where('name', 'like', 'Gebäude%')->count());
    }

    public function test_reimport_with_a_unique_parent_still_fails_only_as_duplicates(): void
    {
        $rows = [['HQ', '', '', '', ''], ['Room', 'HQ', '', '', '']];
        $actor = $this->actor();
        $this->upload($rows, $actor);

        $this->upload($rows, $actor)->assertSessionHas('importResult', fn ($r) => $r['imported'] === 0
            && collect($r['failed'])->pluck('message')->all() === [
                'A location named HQ already exists.',
                'A location named Room already exists (under HQ or without a parent).',
            ]);
    }

    public function test_a_duplicate_under_a_deleted_parent_is_recognised(): void
    {
        $parent = Location::create(['name' => 'Old Site']);
        Location::create(['name' => 'Store', 'parent_id' => $parent->id]);
        $parent->delete();

        $this->upload([['Store', 'Old Site', '', '', '']])
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 0 && $r['failed'] === [
                ['row' => 2, 'message' => 'A location named Store already exists (under Old Site or without a parent).'],
            ]);
        $this->assertSame(1, Location::where('name', 'Store')->count());
    }

    public function test_a_duplicate_of_a_deleted_location_says_so(): void
    {
        Location::create(['name' => 'Gone'])->delete();

        $this->upload([['Gone', '', '', '', '']])
            ->assertSessionHas('importResult', fn ($r) => $r['failed'] === [
                ['row' => 2, 'message' => 'A location named Gone already exists (possibly a deleted record).'],
            ]);
    }

    public function test_an_unexpected_error_while_linking_becomes_a_warning(): void
    {
        $manager = User::factory()->create(['email' => 'boss@example.com']);
        Location::updating(function (Location $l) {
            if ($l->isDirty('manager_id')) {
                throw new \RuntimeException('boom');
            }
        });

        $this->upload([['HQ', '', '', '', 'boss@example.com'], ['Room', 'HQ', '', '', '']])
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 2 && $r['failed'] === []
                && $r['warnings'] === [['row' => 2, 'message' => 'references could not be linked (unexpected error), left empty']]);

        $this->assertNull(Location::where('name', 'HQ')->value('manager_id'));
        $this->assertSame(Location::where('name', 'HQ')->value('id'), Location::where('name', 'Room')->value('parent_id'));
        $this->assertNotNull($manager);
    }

    public function test_all_columns_are_stored(): void
    {
        $header = ['name', 'address', 'address2', 'city', 'state', 'zip', 'country', 'phone', 'currency', 'notes'];
        $this->actingAs($this->actor())->post('/app/locations/import', ['file' => $this->xlsx([
            $header, ['HQ', 'Main St 1', 'Floor 2', 'Berlin', 'BE', '01234', 'de', '+49 30', 'EUR', 'Some note'],
        ])]);

        $l = Location::where('name', 'HQ')->sole();
        $this->assertSame(['Main St 1', 'Floor 2', 'Berlin', 'BE', '01234', 'DE', '+49 30', 'EUR', 'Some note'],
            [$l->address, $l->address2, $l->city, $l->state, $l->zip, $l->country, $l->phone, $l->currency, $l->notes]);
    }

    public function test_import_without_the_create_permission_is_forbidden(): void
    {
        $this->actingAs($this->actor(['import' => 1]))
            ->post('/app/locations/import', ['file' => $this->csvFile('name
X
')])->assertForbidden();
        $this->assertSame(0, Location::count());
    }

    public function test_template_and_index_props(): void
    {
        $this->actingAs($this->actor())->get('/app/locations/import/template')->assertDownload('locations-import-template.xlsx');
        $this->actingAs($this->actor())->get('/app/locations')->assertInertia(fn (Assert $p) => $p
            ->where('importColumns.0.name', 'name')->etc());
        $this->actingAs($this->actor(['locations.view' => 1, 'locations.create' => 1]))->get('/app/locations')
            ->assertInertia(fn (Assert $p) => $p->where('importColumns', [])->etc());
        $this->actingAs($this->actor(['import' => 1]))->get('/app/locations/import/template')->assertForbidden();
    }
}
