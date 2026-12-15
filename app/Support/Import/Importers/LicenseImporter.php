<?php

namespace App\Support\Import\Importers;

use App\Enums\CategoryType;
use App\Models\Category;
use App\Models\License;
use App\Models\Manufacturer;
use App\Models\Supplier;
use App\Models\User;
use App\Services\LicenseService;
use App\Support\Import\ImportColumn;
use App\Support\Import\Importer;
use App\Support\Import\ImportResult;
use App\Support\Import\ImportsRows;
use App\Support\Import\RelatedRecords;
use App\Support\Import\RowImportException;
use App\Support\Import\ValueParser;

/**
 * Creates licenses and their seats (through LicenseService, like the form). A duplicate is the
 * same name and product key; keys are encrypted, so the name is matched in SQL and the key
 * after decrypting. Without `licenses.keys` the key is neither stored nor compared.
 */
class LicenseImporter implements Importer
{
    use ImportsRows;

    public function __construct(private readonly LicenseService $licenses) {}

    public static function area(): string
    {
        return 'licenses';
    }

    public function columns(): array
    {
        return [
            new ImportColumn('name', required: true, help: __('imports.column_help.license_name')),
            new ImportColumn('seats', required: true, help: __('imports.column_help.seats')),
            new ImportColumn('product_key', help: __('imports.column_help.product_key')),
            new ImportColumn('category', help: __('imports.column_help.license_category')),
            new ImportColumn('manufacturer', help: __('imports.column_help.created')),
            new ImportColumn('supplier', help: __('imports.column_help.created')),
            new ImportColumn('licensed_to_name'),
            new ImportColumn('licensed_to_email'),
            new ImportColumn('reassignable', help: __('imports.column_help.yes_no_default_yes')),
            new ImportColumn('maintained', help: __('imports.column_help.yes_no')),
            new ImportColumn('purchase_date', help: __('imports.column_help.date')),
            new ImportColumn('purchase_cost', help: __('imports.column_help.decimal')),
            new ImportColumn('order_number'),
            new ImportColumn('purchase_order'),
            new ImportColumn('expiration_date', help: __('imports.column_help.date')),
            new ImportColumn('termination_date', help: __('imports.column_help.date')),
            new ImportColumn('min_amt', help: __('imports.column_help.min_seats')),
            new ImportColumn('notes'),
        ];
    }

    public function import(array $rows, User $actor, int $firstLine = 2): ImportResult
    {
        $result = new ImportResult;
        $mayHaveKeys = $actor->can('licenses.keys');
        $ignoredKeyLine = null;

        $this->eachRow($rows, $firstLine, $result, function (array $row, int $line) use ($mayHaveKeys, &$ignoredKeyLine): void {
            $key = RelatedRecords::text($row['product_key'] ?? null, 'product_key', 5000);
            if (! $mayHaveKeys) {
                if ($key !== null) {
                    $ignoredKeyLine ??= $line;
                }
                $key = null;
            }

            $name = RelatedRecords::text($row['name'] ?? null, 'name', 191);
            if ($name === null) {
                throw new RowImportException(__('imports.errors.missing_in', ['column' => 'name']));
            }
            $seats = RelatedRecords::integer($row['seats'] ?? null, 'seats', 1, 10000);
            if ($seats === null) {
                throw new RowImportException(__('imports.errors.missing_in', ['column' => 'seats']));
            }
            if (($existing = $this->existing($name, $key)) !== null) {
                throw new RowImportException(__('imports.errors.license_exists', ['name' => $name, 'note' => RelatedRecords::deletedNote($existing)]));
            }

            $email = RelatedRecords::text($row['licensed_to_email'] ?? null, 'licensed_to_email', 191);
            if ($email !== null && filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
                throw new RowImportException(__('imports.errors.invalid.email', ['column' => 'licensed_to_email', 'value' => $email]));
            }
            $attributes = [
                'name' => $name,
                'product_key' => $key,
                'licensed_to_name' => RelatedRecords::text($row['licensed_to_name'] ?? null, 'licensed_to_name', 191),
                'licensed_to_email' => $email,
                'purchase_date' => ValueParser::date($row['purchase_date'] ?? null, 'purchase_date'),
                'purchase_cost' => RelatedRecords::cost($row['purchase_cost'] ?? null),
                'order_number' => RelatedRecords::text($row['order_number'] ?? null, 'order_number', 191),
                'purchase_order' => RelatedRecords::text($row['purchase_order'] ?? null, 'purchase_order', 191),
                'expiration_date' => ValueParser::date($row['expiration_date'] ?? null, 'expiration_date'),
                'termination_date' => ValueParser::date($row['termination_date'] ?? null, 'termination_date'),
                'min_amt' => RelatedRecords::integer($row['min_amt'] ?? null, 'min_amt', 0, 10000),
                'notes' => RelatedRecords::text($row['notes'] ?? null, 'notes', 5000),
            ];
            foreach (['reassignable', 'maintained'] as $flag) {
                if (RelatedRecords::text($row[$flag] ?? null, $flag, 20) !== null) {
                    $attributes[$flag] = ValueParser::boolean($row[$flag], $flag);
                }
            }

            $related = [
                'category' => [Category::class, ['category_type' => CategoryType::LICENSE]],
                'manufacturer' => [Manufacturer::class, []],
                'supplier' => [Supplier::class, []],
            ];
            foreach ($related as $column => [$class, $scope]) {
                $value = RelatedRecords::text($row[$column] ?? null, $column, 191);
                $attributes["{$column}_id"] = $value === null ? null : RelatedRecords::findOrCreateByName($class, $value, $scope)->getKey();
            }

            $license = License::query()->create($attributes);
            $this->licenses->syncSeats($license, $seats);
        });

        if ($ignoredKeyLine !== null) {
            $result->warn($ignoredKeyLine, __('imports.warnings.product_keys_ignored'));
        }

        return $result;
    }

    /**
     * A license of this name (live first, then soft-deleted) whose decrypted key equals $key,
     * ignoring case and whitespace (empty equals empty), or null.
     */
    private function existing(string $name, ?string $key): ?License
    {
        $wanted = self::comparableKey($key ?? '');

        return License::withTrashed()
            ->whereRaw('LOWER(name) = ?', [mb_strtolower($name)])
            ->get()
            ->filter(function (License $license) use ($wanted): bool {
                $stored = $license->getRawOriginal('product_key') === null ? '' : $license->readableProductKey();

                // A key that cannot be decrypted matches nothing.
                return $stored !== null && self::comparableKey($stored) === $wanted;
            })
            ->sortBy(fn (License $license) => $license->trashed() ? 1 : 0)
            ->first();
    }

    /** A product key as compared for duplicates: lowercase, without any whitespace. */
    private static function comparableKey(string $key): string
    {
        return mb_strtolower((string) preg_replace('/[\s\x{00A0}]+/u', '', $key));
    }
}
