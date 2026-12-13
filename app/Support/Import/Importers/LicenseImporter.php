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
            new ImportColumn('name', required: true, help: 'The same name and product key fails the row.'),
            new ImportColumn('seats', required: true, help: 'Number of seats, 1 to 10000.'),
            new ImportColumn('product_key', help: 'Only imported with the permission to see product keys.'),
            new ImportColumn('category', help: 'Created as license category when none matches.'),
            new ImportColumn('manufacturer', help: 'Created when none matches.'),
            new ImportColumn('supplier', help: 'Created when none matches.'),
            new ImportColumn('licensed_to_name'),
            new ImportColumn('licensed_to_email'),
            new ImportColumn('reassignable', help: 'yes/no; blank keeps the default (yes).'),
            new ImportColumn('maintained', help: 'yes/no.'),
            new ImportColumn('purchase_date', help: 'YYYY-MM-DD or DD.MM.YYYY.'),
            new ImportColumn('purchase_cost', help: 'A comma or a dot as decimal separator.'),
            new ImportColumn('order_number'),
            new ImportColumn('purchase_order'),
            new ImportColumn('expiration_date', help: 'YYYY-MM-DD or DD.MM.YYYY.'),
            new ImportColumn('termination_date', help: 'YYYY-MM-DD or DD.MM.YYYY.'),
            new ImportColumn('min_amt', help: 'Warn when fewer seats than this are free.'),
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
                throw new RowImportException('Missing required value: name.');
            }
            $seats = RelatedRecords::integer($row['seats'] ?? null, 'seats', 1, 10000);
            if ($seats === null) {
                throw new RowImportException('Missing required value: seats.');
            }
            if (($existing = $this->existing($name, $key)) !== null) {
                throw new RowImportException("A license named {$name} with this product key already exists".RelatedRecords::deletedNote($existing).'.');
            }

            $email = RelatedRecords::text($row['licensed_to_email'] ?? null, 'licensed_to_email', 191);
            if ($email !== null && filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
                throw new RowImportException("Invalid email in licensed_to_email: {$email}.");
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
            $result->warn($ignoredKeyLine, 'product keys are only imported with the permission to see them; they were ignored');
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
