<?php

namespace Tests\Feature\Locale;

use App\Enums\CategoryType;
use App\Enums\HandoverType;
use App\Enums\MaintenanceType;
use App\Enums\Permission;
use App\Enums\StatusLabelType;
use App\Models\Asset;
use App\Models\User;
use App\Services\CheckoutService;
use App\Support\Assets\AssetHistory;
use App\Support\Import\RowImportException;
use App\Support\Import\ValueParser;
use App\Support\Locale\Locales;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\App;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ServerTextsTest extends TestCase
{
    use RefreshDatabase;

    private function actor(string $locale): User
    {
        return User::factory()->superuser()->create(['login_enabled' => true, 'locale' => $locale]);
    }

    private function importError(string $value, string $column): string
    {
        try {
            ValueParser::date($value, $column);
        } catch (RowImportException $e) {
            return $e->getMessage();
        }
        $this->fail('No RowImportException thrown.');
    }

    private function csvHeader(User $actor): array
    {
        Asset::factory()->create();
        $response = $this->actingAs($actor)->get('/app/reports/inventory_by_location/export?format=csv');
        $response->assertOk();
        $body = $response->streamedContent();
        $first = strtok(ltrim($body, "\u{FEFF}"), "\n");

        return [str_getcsv((string) $first, ',', '"', '\\'), (string) $response->headers->get('content-disposition')];
    }

    public function test_validation_messages_and_attribute_names_are_german(): void
    {
        $this->actingAs($this->actor('de'))->post('/app/users', ['lastname' => 'Muster', 'email' => 'nope'])
            ->assertSessionHasErrors([
                'firstname' => 'Vorname muss ausgefüllt werden.',
                'email' => 'E-Mail-Adresse muss eine gültige E-Mail-Adresse sein.',
            ]);
    }

    public function test_validation_messages_are_english(): void
    {
        $this->actingAs($this->actor('en'))->post('/app/users', ['lastname' => 'Muster', 'email' => 'nope'])
            ->assertSessionHasErrors([
                'firstname' => 'The firstname field is required.',
                'email' => 'The email field must be a valid email address.',
            ]);
    }

    public function test_flash_message_follows_the_user(): void
    {
        $asset = Asset::factory()->create();
        $payload = ['asset_id' => $asset->id, 'type' => 'repair', 'title' => 'Display', 'start_date' => '2026-12-01'];

        $this->actingAs($this->actor('de'))->post('/app/maintenances', $payload)
            ->assertSessionHas('success', 'Wartung erstellt.');
        $this->actingAs($this->actor('en'))->post('/app/maintenances', $payload)
            ->assertSessionHas('success', 'Maintenance created.');
    }

    public function test_enum_labels_follow_the_locale(): void
    {
        App::setLocale('de');
        $this->assertSame('Reparatur', MaintenanceType::REPAIR->label());
        $this->assertSame('Zubehör', CategoryType::ACCESSORY->getLabel());
        $this->assertSame('Einsatzbereit', StatusLabelType::DEPLOYABLE->getLabel());
        $this->assertSame('Ausgabe', HandoverType::ISSUE->getLabel());

        App::setLocale('en');
        $this->assertSame('Repair', MaintenanceType::REPAIR->label());
        $this->assertSame('Accessory', CategoryType::ACCESSORY->getLabel());
        $this->assertSame('Deployable', StatusLabelType::DEPLOYABLE->getLabel());
        $this->assertSame('View reports', Permission::REPORTS_VIEW->label());
    }

    public function test_option_lists_follow_the_request_locale(): void
    {
        $this->actingAs($this->actor('de'))->get('/app/maintenances')
            ->assertInertia(fn (Assert $p) => $p->where('maintenanceTypeOptions.1', ['value' => 'repair', 'label' => 'Reparatur'])->etc());
    }

    public function test_report_export_header_and_file_name_are_german(): void
    {
        [$header, $disposition] = $this->csvHeader($this->actor('de'));

        $this->assertSame(['Standort', 'Kategorie', 'Modell', 'Seriennummer', 'Status', 'Zugewiesen an'], $header);
        $this->assertStringContainsString('bestand-nach-standort-', $disposition);
    }

    public function test_report_export_header_and_file_name_are_english(): void
    {
        [$header, $disposition] = $this->csvHeader($this->actor('en'));

        $this->assertSame(['Location', 'Category', 'Model', 'Serial number', 'Status', 'Assigned to'], $header);
        $this->assertStringContainsString('inventory-by-location-', $disposition);
    }

    public function test_import_row_error_keeps_the_column_name(): void
    {
        App::setLocale('en');
        $this->assertSame('Invalid date in expiration_date: 31.02.2026.', $this->importError('31.02.2026', 'expiration_date'));

        Locales::using('de', function () {
            $this->assertSame('Ungültiges Datum in expiration_date: 31.02.2026.', $this->importError('31.02.2026', 'expiration_date'));
        });
    }

    public function test_history_labels_follow_the_viewer(): void
    {
        $asset = Asset::factory()->create(['name' => 'Old']);
        $asset->update(['name' => 'New']);

        App::setLocale('de');
        $entry = collect(AssetHistory::for($asset->fresh()))->firstWhere('event', 'updated');
        $this->assertSame('Geändert', $entry['event_label']);
        $this->assertSame('Name', collect($entry['changes'])->firstWhere('field', 'name')['label']);

        App::setLocale('en');
        $entry = collect(AssetHistory::for($asset->fresh()))->firstWhere('event', 'updated');
        $this->assertSame('Updated', $entry['event_label']);
    }

    public function test_service_errors_follow_the_locale(): void
    {
        $asset = Asset::factory()->create(['assignee_type' => User::class, 'assignee_id' => User::factory()->create()->id]);

        $message = fn () => rescue(fn () => app(CheckoutService::class)->checkOut($asset->fresh(), User::factory()->create()), fn ($e) => $e->getMessage(), false);

        $this->assertSame('The asset is already checked out. Check it in first.', $message());
        $this->assertSame('Das Asset ist bereits ausgegeben. Nehmen Sie es zuerst zurück.', Locales::using('de', $message));
    }

    public function test_offboarding_note_hint_quotes_the_stored_note(): void
    {
        foreach (['en', 'de'] as $locale) {
            $note = trans('users.offboard.note', ['name' => ':name'], $locale);
            $this->assertStringContainsString($note, trans('users.offboard.note_hint', [], $locale));
        }
    }
}
