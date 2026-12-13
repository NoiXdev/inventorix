<?php

namespace Tests\Feature\App;

use App\Models\Asset;
use App\Models\User;
use App\Support\Import\ImportColumn;
use App\Support\Import\ImportRegistry;
use DateTimeImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\MakesSpreadsheets;
use Tests\TestCase;

class ImportControllerTest extends TestCase
{
    use MakesSpreadsheets;
    use RefreshDatabase;

    private function actor(array $permissions = ['import' => 1, 'assets.create' => 1, 'assets.view' => 1]): User
    {
        return User::factory()->withPermissions($permissions)->create(['login_enabled' => true]);
    }

    public function test_template_is_an_xlsx_with_the_area_columns_as_header(): void
    {
        $response = $this->actingAs($this->actor())->get('/app/assets/import/template');

        $response->assertOk();
        $response->assertDownload('assets-import-template.xlsx');
        $expected = array_values(array_map(
            fn (ImportColumn $c) => $c->name,
            array_filter(ImportRegistry::for('assets')->columns(), fn (ImportColumn $c) => ! $c->hidden),
        ));
        $rows = $this->readXlsx($response->baseResponse->getFile()->getPathname());
        $this->assertSame([$expected], $rows);
        $this->assertContains('status', $expected);
        $this->assertNotContains('owner', $expected);
    }

    public function test_upload_without_import_permission_is_forbidden(): void
    {
        $this->actingAs($this->actor(['assets.create' => 1]))
            ->post('/app/assets/import', ['file' => $this->csvFile("status\nin-use\n")])
            ->assertForbidden();
        $this->actingAs($this->actor(['assets.create' => 1]))->get('/app/assets/import/template')->assertForbidden();
        $this->assertSame(0, Asset::count());
    }

    public function test_upload_without_the_area_create_permission_is_forbidden(): void
    {
        $this->actingAs($this->actor(['import' => 1]))
            ->post('/app/assets/import', ['file' => $this->csvFile("status\nin-use\n")])
            ->assertForbidden();
        $this->actingAs($this->actor(['import' => 1]))->get('/app/assets/import/template')->assertForbidden();
        $this->assertSame(0, Asset::count());
    }

    public function test_unknown_area_is_not_found(): void
    {
        $this->actingAs($this->actor())
            ->post('/app/nonsense/import', ['file' => $this->csvFile("status\nin-use\n")])
            ->assertNotFound();
        $this->actingAs($this->actor())->get('/app/nonsense/import/template')->assertNotFound();
    }

    public function test_result_lands_in_the_session_and_the_shared_prop(): void
    {
        $actor = $this->actor();

        $this->actingAs($actor)
            ->from('/app/assets')
            ->post('/app/assets/import', ['file' => $this->csvFile("status,serial\nin-use,SN-1\nnonsense,SN-2\n")])
            ->assertRedirect('/app/assets')
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 1
                && $r['failed'] === [['row' => 3, 'message' => 'Unknown status [nonsense].']]
                && $r['warnings'] === []);

        $this->actingAs($actor)
            ->withSession(['importResult' => ['imported' => 2, 'failed' => [], 'warnings' => []]])
            ->get('/app/assets')
            ->assertInertia(fn (Assert $p) => $p->where('importResult.imported', 2)->etc());

        $this->actingAs($actor)->get('/app/assets')
            ->assertInertia(fn (Assert $p) => $p->where('importResult', null)->etc());
    }

    public function test_assets_import_from_xlsx_with_reordered_columns(): void
    {
        $file = $this->xlsx([
            ['Serial', 'Purchase Date', 'Status', 'Asset Tag', 'Purchase Cost', 'Shoe size'],
            ['SN-X', new DateTimeImmutable('2024-01-05'), 'in-use', '00042', 999.5, '44'],
        ]);

        $this->actingAs($this->actor())
            ->from('/app/assets')
            ->post('/app/assets/import', ['file' => $file])
            ->assertSessionHasNoErrors()
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 1 && $r['failed'] === []);

        $asset = Asset::sole();
        $this->assertSame('SN-X', $asset->serial);
        $this->assertSame('00042', $asset->asset_tag);
        $this->assertSame('2024-01-05', $asset->purchase_date->toDateString());
        $this->assertSame('999.50', $asset->purchase_cost);
    }

    public function test_index_passes_import_columns_only_to_users_who_may_import(): void
    {
        $this->actingAs($this->actor())->get('/app/assets')
            ->assertInertia(fn (Assert $p) => $p
                ->where('importColumns.0.name', 'id')
                ->where('importColumns', fn ($cols) => collect($cols)->firstWhere('name', 'status')['required'] === true
                    && collect($cols)->firstWhere('name', 'owner') === null)
                ->etc());

        $this->actingAs($this->actor(['assets.view' => 1, 'assets.create' => 1]))->get('/app/assets')
            ->assertInertia(fn (Assert $p) => $p->where('importColumns', [])->etc());
    }
}
