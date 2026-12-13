<?php

namespace Tests\Feature\Import;

use App\Enums\CategoryType;
use App\Models\Category;
use App\Models\Location;
use App\Models\Manufacturer;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\MakesSpreadsheets;
use Tests\TestCase;

/** The behaviour accessories, consumables and components share on import. */
abstract class StockImporterTestCase extends TestCase
{
    use MakesSpreadsheets;
    use RefreshDatabase;

    /** @return class-string<Model> */
    abstract protected function model(): string;

    abstract protected function area(): string;

    abstract protected function categoryType(): CategoryType;

    protected function actor(?array $permissions = null): User
    {
        return User::factory()->withPermissions($permissions ?? ['import' => 1, $this->area().'.create' => 1, $this->area().'.view' => 1])
            ->create(['login_enabled' => true]);
    }

    /** @param list<string> $header */
    protected function upload(array $header, array $rows, ?User $actor = null): TestResponse
    {
        return $this->actingAs($actor ?? $this->actor())->from('/app/'.$this->area())
            ->post('/app/'.$this->area().'/import', ['file' => $this->xlsx([$header, ...$rows])]);
    }

    public function test_quantity_must_be_at_least_one_and_a_name_is_required(): void
    {
        $this->upload(['name', 'qty'], [['A', 0], ['B', ''], ['', 3], ['C', 'many'], ['D', -2], ['E', 1]])
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 1
                && collect($r['failed'])->pluck('row')->all() === [2, 3, 4, 5, 6]);
        $this->assertSame(['E'], $this->model()::pluck('name')->all());
    }

    public function test_a_missing_qty_column_rejects_the_file(): void
    {
        $this->upload(['name'], [['A']])->assertSessionHasErrors('file');
        $this->assertSame(0, $this->model()::count());
    }

    public function test_category_is_created_with_the_area_type_and_other_types_are_not_reused(): void
    {
        $other = Category::create(['name' => 'Cables', 'category_type' => $this->categoryType() === CategoryType::ASSET ? CategoryType::LICENSE : CategoryType::ASSET]);
        $same = Category::create(['name' => 'Parts', 'category_type' => $this->categoryType()]);

        $this->upload(['name', 'qty', 'category'], [['A', 1, 'cables'], ['B', 1, 'PARTS'], ['C', 1, 'New']]);

        $this->assertSame($same->id, $this->model()::where('name', 'B')->value('category_id'));
        $created = $this->model()::where('name', 'A')->first()->category;
        $this->assertNotSame($other->id, $created->id);
        $this->assertSame($this->categoryType(), $created->category_type);
        $this->assertSame($this->categoryType(), $this->model()::where('name', 'C')->first()->category->category_type);
        $this->assertSame(2, Category::whereRaw('LOWER(name) = ?', ['cables'])->count());
    }

    public function test_duplicates_fail_by_name_manufacturer_and_model_number(): void
    {
        $acme = Manufacturer::create(['name' => 'Acme']);
        $this->model()::factory()->create(['name' => 'Thing', 'manufacturer_id' => $acme->id, 'model_number' => 'X1', 'qty' => 1]);
        $this->model()::factory()->create(['name' => 'Bare', 'manufacturer_id' => null, 'model_number' => null, 'qty' => 1])->delete();

        $this->upload(['name', 'qty', 'manufacturer', 'model_number'], [
            ['thing', 1, 'ACME', 'x1'],   // duplicate
            ['Thing', 1, 'ACME', 'X2'],   // other model number
            ['Thing', 1, '', 'X1'],       // other manufacturer (none)
            ['Bare', 1, '', ''],          // duplicate of a soft-deleted one, empty equals empty
            ['Twin', 1, '', ''],
            ['TWIN', 1, '', ''],          // in-file duplicate
        ])->assertSessionHas('importResult', fn ($r) => $r['imported'] === 3
            && collect($r['failed'])->pluck('row')->all() === [2, 5, 7]);

        $this->assertSame(1, Manufacturer::where('name', 'Acme')->count());
    }

    public function test_reimport_doubles_nothing(): void
    {
        $rows = [['A', 2, 'Acme', 'M1'], ['B', 1, '', '']];
        $actor = $this->actor();
        $this->upload(['name', 'qty', 'manufacturer', 'model_number'], $rows, $actor);
        $this->assertSame(2, $this->model()::count());

        $this->upload(['name', 'qty', 'manufacturer', 'model_number'], $rows, $actor)
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 0 && count($r['failed']) === 2);
        $this->assertSame(2, $this->model()::count());
        $this->assertSame(1, Manufacturer::count());
    }

    public function test_related_records_are_found_case_insensitively_or_created(): void
    {
        $m = Manufacturer::create(['name' => 'Acme']);
        $this->upload(['name', 'qty', 'manufacturer', 'location', 'supplier'], [['A', 1, 'acme', 'Rack 1', 'Shop'], ['B', 1, 'ACME', 'rack 1', 'shop']]);

        $a = $this->model()::where('name', 'A')->first();
        $b = $this->model()::where('name', 'B')->first();
        $this->assertSame($m->id, $a->manufacturer_id);
        $this->assertSame($a->location_id, $b->location_id);
        $this->assertNotNull($a->location_id);
        $this->assertSame(1, Manufacturer::count());
    }

    public function test_a_created_location_warns_and_a_path_resolves_through_the_hierarchy(): void
    {
        $a = Location::create(['name' => 'Building A']);
        $lagerA = Location::create(['name' => 'Lager', 'parent_id' => $a->id]);
        Location::create(['name' => 'Lager', 'parent_id' => Location::create(['name' => 'Building B'])->id]);

        $this->upload(['name', 'qty', 'location'], [
            ['A', 1, 'Building A / Lager'],
            ['B', 1, 'Lager'],                 // two matches: fails
            ['C', 1, 'Rack 9'],                // created at top level
            ['D', 1, 'Building A / Shelf'],    // created under Building A
        ])->assertSessionHas('importResult', fn ($r) => $r['imported'] === 3
            && $r['failed'] === [['row' => 3, 'message' => "Location Lager is ambiguous (2 matches); write it as a path like 'Building A / Lager'."]]
            && $r['warnings'] === [
                ['row' => 4, 'message' => 'location Rack 9 created at top level'],
                ['row' => 5, 'message' => 'location Shelf created under Building A'],
            ]);

        $this->assertSame($lagerA->id, $this->model()::where('name', 'A')->value('location_id'));
        $this->assertNull(Location::where('name', 'Rack 9')->value('parent_id'));
        $this->assertSame($a->id, Location::where('name', 'Shelf')->value('parent_id'));
    }

    public function test_a_name_made_ambiguous_by_an_earlier_row_of_the_file_fails(): void
    {
        Location::create(['name' => 'Lager']);

        $this->upload(['name', 'qty', 'location'], [
            ['A', 1, 'Lager'],                 // the one existing Lager
            ['B', 1, 'Building C / Lager'],    // creates a second Lager
            ['C', 1, 'lager'],                 // now ambiguous
        ])->assertSessionHas('importResult', fn ($r) => $r['imported'] === 2
            && collect($r['failed'])->pluck('row')->all() === [4]
            && str_contains($r['failed'][0]['message'], 'Location lager is ambiguous (2 matches)'));
    }

    public function test_a_failed_row_keeps_no_location_and_no_warning(): void
    {
        $this->upload(['name', 'qty', 'location', 'min_amt'], [['A', 1, 'Brand New', 'lots']])
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 0 && $r['warnings'] === []
                && $r['failed'] === [['row' => 2, 'message' => 'Invalid whole number in min_amt: lots.']]);
        $this->assertSame(0, Location::count());
    }

    public function test_a_duplicate_of_a_deleted_record_says_so(): void
    {
        $this->model()::factory()->create(['name' => 'Gone', 'manufacturer_id' => null, 'model_number' => null, 'qty' => 1])->delete();

        $this->upload(['name', 'qty'], [['Gone', 1]])
            ->assertSessionHas('importResult', fn ($r) => $r['failed'] === [
                ['row' => 2, 'message' => 'Gone already exists with this manufacturer and model number (possibly a deleted record).'],
            ]);
    }

    public function test_bad_values_fail_the_row_cleanly(): void
    {
        $this->upload(['name', 'qty', 'min_amt', 'model_number', 'notes'], [
            ['A', 1, -1, '', ''],
            ['B', 1, '', str_repeat('x', 192), ''],
            ['C', 1, '', '', str_repeat('x', 5001)],
            [str_repeat('n', 192), 1, '', '', ''],
            ['D', 1, 5, 'ok', 'fine'],
        ])->assertSessionHas('importResult', fn ($r) => $r['imported'] === 1
            && collect($r['failed'])->pluck('row')->all() === [2, 3, 4, 5]);
    }

    public function test_import_without_the_create_permission_is_forbidden(): void
    {
        $this->actingAs($this->actor(['import' => 1]))
            ->post('/app/'.$this->area().'/import', ['file' => $this->csvFile("name,qty\nX,1\n")])->assertForbidden();
        $this->assertSame(0, $this->model()::count());
    }

    public function test_template_and_index_props(): void
    {
        $area = $this->area();
        $this->actingAs($this->actor())->get("/app/{$area}/import/template")->assertDownload("{$area}-import-template.xlsx");
        $this->actingAs($this->actor())->get("/app/{$area}")->assertInertia(fn (Assert $p) => $p
            ->where('importColumns.0.name', 'name')->where('importColumns.1.name', 'qty')->etc());
        $this->actingAs($this->actor(["{$area}.view" => 1, "{$area}.create" => 1]))->get("/app/{$area}")
            ->assertInertia(fn (Assert $p) => $p->where('importColumns', [])->etc());
        $this->actingAs($this->actor(['import' => 1]))->get("/app/{$area}/import/template")->assertForbidden();
    }
}
