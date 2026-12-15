<?php

namespace Tests\Unit\Import;

use App\Models\Location;
use App\Support\Import\LocationPath;
use App\Support\Import\RowImportException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LocationPathTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_unique_name_and_a_path_resolve_exactly(): void
    {
        $a = Location::create(['name' => 'Building A']);
        $b = Location::create(['name' => 'Building B']);
        $lagerA = Location::create(['name' => 'Lager', 'parent_id' => $a->id]);
        $lagerB = Location::create(['name' => 'Lager', 'parent_id' => $b->id]);
        $shelf = Location::create(['name' => 'Regal 1', 'parent_id' => $lagerB->id]);

        $this->assertTrue(LocationPath::find('building a')->is($a));
        $this->assertTrue(LocationPath::find(' Building A / lager ')->is($lagerA));
        $this->assertTrue(LocationPath::find('Building B / Lager')->is($lagerB));
        $this->assertTrue(LocationPath::find('Lager / Regal 1')->is($shelf)); // may start at any level
        $this->assertTrue(LocationPath::find('Building B / Lager / Regal 1')->is($shelf));
        $this->assertNull(LocationPath::find('Building A / Regal 1'));
        $this->assertNull(LocationPath::find('Nowhere'));
    }

    public function test_a_slash_without_spaces_is_part_of_the_name(): void
    {
        $room = Location::create(['name' => 'Raum 1/2']);

        $this->assertTrue(LocationPath::find('Raum 1/2')->is($room));
    }

    public function test_an_ambiguous_name_fails_with_a_path_hint(): void
    {
        $a = Location::create(['name' => 'Building A']);
        Location::create(['name' => 'Lager', 'parent_id' => $a->id]);
        Location::create(['name' => 'Lager']);

        try {
            LocationPath::findOrCreate('Lager');
            $this->fail('No exception');
        } catch (RowImportException $e) {
            $this->assertSame("Location Lager is ambiguous (2 matches); write it as a path like 'Building A / Lager'.", $e->getMessage());
        }
        $this->assertSame(2, Location::where('name', 'Lager')->count());
    }

    public function test_soft_deleted_locations_do_not_count(): void
    {
        $live = Location::create(['name' => 'Lager']);
        Location::create(['name' => 'Lager'])->delete();

        $this->assertTrue(LocationPath::find('Lager')->is($live));
    }

    public function test_find_or_create_creates_at_top_level_or_under_the_existing_prefix(): void
    {
        $a = Location::create(['name' => 'Building A']);

        [$top, $warning] = LocationPath::findOrCreate('Store');
        $this->assertNull($top->parent_id);
        $this->assertSame('location Store created at top level', $warning);

        [$lager, $warning] = LocationPath::findOrCreate('Building A / Lager / Regal 1');
        $this->assertSame('location Lager / Regal 1 created under Building A', $warning);
        $this->assertSame('Regal 1', $lager->name);
        $this->assertSame($a->id, Location::where('name', 'Lager')->value('parent_id'));
        $this->assertSame(Location::where('name', 'Lager')->value('id'), $lager->parent_id);

        [$again, $warning] = LocationPath::findOrCreate('building a / lager / regal 1');
        $this->assertTrue($again->is($lager));
        $this->assertNull($warning);

        [$new, $warning] = LocationPath::findOrCreate('Building C / Lager');
        $this->assertSame('location Building C / Lager created at top level', $warning);
        $this->assertSame('Building C', $new->parent->name);
    }

    public function test_an_empty_segment_fails_naming_the_column(): void
    {
        foreach (['A /  / B', 'Gebäude A /', '/ Lager', 'A //  B', ' › Lager'] as $cell) {
            try {
                LocationPath::findOrCreate($cell);
                $this->fail("No exception for {$cell}");
            } catch (RowImportException $e) {
                $this->assertSame('Invalid location path in location: empty segment.', $e->getMessage(), $cell);
            }
            try {
                LocationPath::segments($cell, 'parent');
                $this->fail("No exception for {$cell}");
            } catch (RowImportException $e) {
                $this->assertSame('Invalid location path in parent: empty segment.', $e->getMessage(), $cell);
            }
        }
        $this->assertSame(0, Location::count());
    }

    public function test_the_ui_separator_splits_a_path_too(): void
    {
        $a = Location::create(['name' => 'Building A']);
        $lager = Location::create(['name' => 'Lager', 'parent_id' => $a->id]);
        Location::create(['name' => 'Lager']);

        $this->assertSame(['Building A', 'Lager'], LocationPath::segments('Building A › Lager'));
        $this->assertTrue(LocationPath::find('Building A › Lager')->is($lager));
        $this->assertSame(['Raum 1›2'], LocationPath::segments('Raum 1›2'));
    }

    public function test_a_literal_name_containing_a_separator_wins_over_a_path(): void
    {
        $a = Location::create(['name' => 'A']);
        Location::create(['name' => 'B', 'parent_id' => $a->id]);
        $literal = Location::create(['name' => 'A / B']);

        $this->assertSame(['a / b'], LocationPath::segments('a / b'));
        $this->assertTrue(LocationPath::find('A / B')->is($literal));
        [$found, $warning] = LocationPath::findOrCreate('A / B');
        $this->assertTrue($found->is($literal));
        $this->assertNull($warning);

        // An in-file name counts as a literal name too.
        $this->assertSame(['X / Y'], LocationPath::segments('X / Y', 'parent', ['x / y']));
        $this->assertSame(['X', 'Y'], LocationPath::segments('X / Y', 'parent'));
    }

    public function test_an_ambiguous_literal_name_keeps_the_ambiguity_error(): void
    {
        $site = Location::create(['name' => 'Site']);
        Location::create(['name' => 'A / B']);
        Location::create(['name' => 'A / B', 'parent_id' => $site->id]);

        $this->expectException(RowImportException::class);
        $this->expectExceptionMessage("Location A / B is ambiguous (2 matches); write it as a path like 'Site / A / B'.");
        LocationPath::findOrCreate('A / B');
    }
}
