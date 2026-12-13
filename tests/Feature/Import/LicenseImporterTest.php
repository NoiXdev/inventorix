<?php

namespace Tests\Feature\Import;

use App\Models\Category;
use App\Models\License;
use App\Models\LicenseSeat;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\MakesSpreadsheets;
use Tests\TestCase;

class LicenseImporterTest extends TestCase
{
    use MakesSpreadsheets;
    use RefreshDatabase;

    private function actor(?array $permissions = null): User
    {
        return User::factory()->withPermissions($permissions ?? ['import' => 1, 'licenses.create' => 1, 'licenses.view' => 1, 'licenses.keys' => 1])
            ->create(['login_enabled' => true]);
    }

    private function upload(array $header, array $rows, ?User $actor = null): TestResponse
    {
        return $this->actingAs($actor ?? $this->actor())->from('/app/licenses')
            ->post('/app/licenses/import', ['file' => $this->xlsx([$header, ...$rows])]);
    }

    public function test_a_full_row_maps_every_column_and_creates_the_seats(): void
    {
        $this->upload(
            ['name', 'seats', 'product_key', 'category', 'manufacturer', 'supplier', 'licensed_to_name', 'licensed_to_email', 'reassignable', 'maintained',
                'purchase_date', 'purchase_cost', 'order_number', 'purchase_order', 'expiration_date', 'termination_date', 'min_amt', 'notes'],
            [['Office', 3, 'AAA-BBB', 'Software', 'Microsoft', 'Reseller', 'Acme GmbH', 'it@acme.test', 'nein', 'ja',
                '01.02.2026', '1.299,00', 'ON-1', 'PO-1', '2027-02-01', '2027-03-01', 1, 'note']],
        )->assertSessionHas('importResult', fn ($r) => $r['imported'] === 1 && $r['failed'] === [] && $r['warnings'] === []);

        $l = License::sole();
        $this->assertSame(3, $l->seats);
        $this->assertSame(3, LicenseSeat::where('license_id', $l->id)->count());
        $this->assertSame('AAA-BBB', $l->product_key);
        $this->assertSame('Acme GmbH', $l->licensed_to_name);
        $this->assertSame('it@acme.test', $l->licensed_to_email);
        $this->assertFalse($l->reassignable);
        $this->assertTrue($l->maintained);
        $this->assertSame('2026-02-01', $l->purchase_date->toDateString());
        $this->assertSame('1299.00', $l->purchase_cost);
        $this->assertSame('2027-02-01', $l->expiration_date->toDateString());
        $this->assertSame('2027-03-01', $l->termination_date->toDateString());
        $this->assertSame(1, $l->min_amt);
        $this->assertSame('ON-1', $l->order_number);
        $this->assertSame('PO-1', $l->purchase_order);
        $this->assertSame('Microsoft', $l->manufacturer->name);
        $this->assertSame('Reseller', $l->supplier->name);
        $this->assertSame('license', $l->category->category_type->value);
    }

    public function test_blank_flags_keep_the_database_defaults(): void
    {
        $this->upload(['name', 'seats'], [['A', 1]]);
        $l = License::sole();
        $this->assertTrue($l->reassignable);
        $this->assertFalse($l->maintained);
    }

    public function test_seats_must_be_between_1_and_10000_and_a_name_is_required(): void
    {
        $this->upload(['name', 'seats'], [['A', 0], ['B', ''], ['', 2], ['C', 'x'], ['D', 10001], ['E', 10000]])
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 1
                && collect($r['failed'])->pluck('row')->all() === [2, 3, 4, 5, 6]);
        $this->assertSame(1, License::count());
        $this->assertSame(10000, LicenseSeat::count());
    }

    public function test_a_missing_seats_column_rejects_the_file(): void
    {
        $this->upload(['name'], [['A']])->assertSessionHasErrors('file');
        $this->assertSame(0, License::count());
    }

    public function test_category_is_typed_and_other_types_are_not_reused(): void
    {
        $asset = Category::create(['name' => 'Software', 'category_type' => 'asset']);
        $this->upload(['name', 'seats', 'category'], [['A', 1, 'software'], ['B', 1, 'Software']]);

        $a = License::where('name', 'A')->first();
        $this->assertNotSame($asset->id, $a->category_id);
        $this->assertSame('license', $a->category->category_type->value);
        $this->assertSame($a->category_id, License::where('name', 'B')->value('category_id'));
    }

    public function test_duplicates_are_name_plus_decrypted_key(): void
    {
        License::factory()->create(['name' => 'Office', 'product_key' => 'KEY-1', 'seats' => 1]);
        License::factory()->create(['name' => 'Bare', 'product_key' => null, 'seats' => 1])->delete();

        $this->upload(['name', 'seats', 'product_key'], [
            ['office', 1, 'KEY-1'],   // same name + key: fails
            ['Office', 1, 'KEY-2'],   // other key: imports
            ['Office', 1, ''],        // no key vs key: imports
            ['Bare', 1, ''],          // empty equals empty, soft-deleted counts: fails
            ['New', 1, ''],
            ['NEW', 1, ''],           // in-file duplicate: fails
            ['Keyed', 1, 'K'],
            ['keyed', 1, 'K'],        // in-file duplicate with key: fails
        ])->assertSessionHas('importResult', fn ($r) => $r['imported'] === 4
            && collect($r['failed'])->pluck('row')->all() === [2, 5, 7, 9]);
    }

    public function test_key_comparison_ignores_case_and_whitespace_and_names_deleted_matches(): void
    {
        License::factory()->create(['name' => 'Office', 'product_key' => 'abcd-1234', 'seats' => 1]);
        License::factory()->create(['name' => 'Gone', 'product_key' => 'X-1', 'seats' => 1])->delete();

        $this->upload(['name', 'seats', 'product_key'], [['Office', 1, ' ABCD-1234 '], ['Office', 1, 'ABCD 1234'], ['Gone', 1, 'x-1']])
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 1 && $r['failed'] === [
                ['row' => 2, 'message' => 'A license named Office with this product key already exists.'],
                ['row' => 4, 'message' => 'A license named Gone with this product key already exists (possibly a deleted record).'],
            ]);
        $this->assertSame(2, License::where('name', 'Office')->count()); // "ABCD 1234" is not "ABCD-1234"
    }

    public function test_bad_values_name_their_column(): void
    {
        $this->upload(['name', 'seats', 'expiration_date', 'maintained', 'licensed_to_email'], [
            ['A', 1, '31.02.2026', '', ''],
            ['B', 1, '', 'vielleicht', ''],
            ['C', 'two', '', '', ''],
            ['D', 1, '', '', 'nope'],
        ])->assertSessionHas('importResult', fn ($r) => collect($r['failed'])->pluck('message')->all() === [
            'Invalid date in expiration_date: 31.02.2026.',
            'Invalid yes/no value in maintained: vielleicht.',
            'Invalid whole number in seats: two.',
            'Invalid email in licensed_to_email: nope.',
        ]);
    }

    public function test_reimport_doubles_nothing(): void
    {
        $rows = [['Office', 2, 'K1'], ['Other', 1, '']];
        $actor = $this->actor();
        $this->upload(['name', 'seats', 'product_key'], $rows, $actor);
        $this->upload(['name', 'seats', 'product_key'], $rows, $actor)
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 0 && count($r['failed']) === 2);
        $this->assertSame(2, License::count());
        $this->assertSame(3, LicenseSeat::count());
    }

    public function test_without_the_keys_permission_keys_are_not_stored_and_one_warning_is_given(): void
    {
        $actor = $this->actor(['import' => 1, 'licenses.create' => 1, 'licenses.view' => 1]);

        $this->upload(['name', 'seats', 'product_key'], [['NoKey', 1, ''], ['A', 1, 'SECRET-1'], ['B', 2, 'SECRET-2']], $actor)
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 3 && $r['failed'] === []
                && count($r['warnings']) === 1 && $r['warnings'][0]['row'] === 3);

        $this->assertSame(0, License::whereNotNull('product_key')->count());
    }

    public function test_without_the_keys_permission_name_plus_empty_key_is_the_duplicate_rule(): void
    {
        License::factory()->create(['name' => 'Keyed', 'product_key' => 'K', 'seats' => 1]);
        License::factory()->create(['name' => 'Plain', 'product_key' => null, 'seats' => 1]);
        $actor = $this->actor(['import' => 1, 'licenses.create' => 1, 'licenses.view' => 1]);

        $this->upload(['name', 'seats', 'product_key'], [['Keyed', 1, 'K'], ['Plain', 1, 'K']], $actor)
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 1
                && collect($r['failed'])->pluck('row')->all() === [3]);
        $this->assertSame(2, License::where('name', 'Keyed')->count());
    }

    public function test_no_warning_without_the_permission_when_no_key_is_given(): void
    {
        $actor = $this->actor(['import' => 1, 'licenses.create' => 1]);
        $this->upload(['name', 'seats'], [['A', 1]], $actor)
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 1 && $r['warnings'] === []);
    }

    public function test_bad_values_fail_the_row_cleanly(): void
    {
        $this->upload(['name', 'seats', 'licensed_to_email', 'purchase_cost', 'min_amt', 'notes', 'product_key'], [
            ['A', 1, 'not-an-email', '', '', '', ''],
            ['B', 1, '', '-1', '', '', ''],
            ['C', 1, '', '', 10001, '', ''],
            ['D', 1, '', '', '', str_repeat('x', 5001), ''],
            ['E', 1, '', '', '', '', str_repeat('k', 5001)],
            [str_repeat('n', 192), 1, '', '', '', '', ''],
            ['F', 1, 'ok@example.com', '12,5', 10, 'fine', 'k'],
        ])->assertSessionHas('importResult', fn ($r) => $r['imported'] === 1
            && collect($r['failed'])->pluck('row')->all() === [2, 3, 4, 5, 6, 7]);
    }

    public function test_import_without_the_create_permission_is_forbidden(): void
    {
        $this->actingAs($this->actor(['import' => 1]))
            ->post('/app/licenses/import', ['file' => $this->csvFile("name,seats\nX,1\n")])->assertForbidden();
        $this->assertSame(0, License::count());
    }

    public function test_template_and_index_props(): void
    {
        $this->actingAs($this->actor())->get('/app/licenses/import/template')->assertDownload('licenses-import-template.xlsx');
        $this->actingAs($this->actor())->get('/app/licenses')->assertInertia(fn (Assert $p) => $p
            ->where('importColumns.0.name', 'name')->where('importColumns.1.name', 'seats')->etc());
        $this->actingAs($this->actor(['licenses.view' => 1, 'licenses.create' => 1]))->get('/app/licenses')
            ->assertInertia(fn (Assert $p) => $p->where('importColumns', [])->etc());
    }
}
