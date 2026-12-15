<?php

namespace App\Support\Import\Importers;

use App\Enums\CategoryType;
use App\Models\Category;
use App\Models\Manufacturer;
use App\Models\Supplier;
use App\Models\User;
use App\Support\Import\Importer;
use App\Support\Import\ImportResult;
use App\Support\Import\ImportsRows;
use App\Support\Import\RelatedRecords;
use App\Support\Import\RowImportException;
use App\Support\Import\ValueParser;
use Illuminate\Database\Eloquent\Model;

/**
 * The shared part of the accessory, consumable and component importers: items with a quantity,
 * category, manufacturer, model number and location. A duplicate is the same name,
 * manufacturer and model number (case-insensitive, empty equals empty, soft-deleted included).
 */
abstract class StockItemImporter implements Importer
{
    use ImportsRows;

    /** @return class-string<Model> */
    abstract protected function model(): string;

    abstract protected function categoryType(): CategoryType;

    /**
     * The area's own attributes (supplier, costs, dates, …) of a row.
     *
     * @param  array<string, mixed>  $row
     * @return array<string, mixed>
     */
    abstract protected function ownAttributes(array $row): array;

    public function import(array $rows, User $actor, int $firstLine = 2): ImportResult
    {
        $result = new ImportResult;
        $model = $this->model();

        $this->eachRow($rows, $firstLine, $result, function (array $row) use ($model): void {
            $name = RelatedRecords::text($row['name'] ?? null, 'name', 191);
            if ($name === null) {
                throw new RowImportException(__('imports.errors.missing_in', ['column' => 'name']));
            }
            $qty = RelatedRecords::integer($row['qty'] ?? null, 'qty', 1, 4294967295);
            if ($qty === null) {
                throw new RowImportException(__('imports.errors.missing_in', ['column' => 'qty']));
            }

            $modelNumber = RelatedRecords::text($row['model_number'] ?? null, 'model_number', 191);
            $attributes = [
                'name' => $name,
                'qty' => $qty,
                'min_amt' => RelatedRecords::integer($row['min_amt'] ?? null, 'min_amt', 0, 4294967295),
                'model_number' => $modelNumber,
                'notes' => RelatedRecords::text($row['notes'] ?? null, 'notes', 5000),
                ...$this->ownAttributes($row),
            ];

            $category = RelatedRecords::text($row['category'] ?? null, 'category', 191);
            $manufacturer = RelatedRecords::text($row['manufacturer'] ?? null, 'manufacturer', 191);
            $attributes['category_id'] = $category === null ? null : RelatedRecords::findOrCreateByName(
                Category::class, $category, ['category_type' => $this->categoryType()],
            )->getKey();
            $attributes['manufacturer_id'] = $manufacturer === null ? null
                : RelatedRecords::findOrCreateByName(Manufacturer::class, $manufacturer)->getKey();
            $attributes['location_id'] = $this->locationId($row['location'] ?? null);

            // After the lookups, so a manufacturer created by an earlier row of this file counts.
            if (($existing = $this->existing($model, $name, $attributes['manufacturer_id'], $modelNumber)) !== null) {
                throw new RowImportException(__('imports.errors.stock_exists', [
                    'item' => $name.($modelNumber !== null ? " ({$modelNumber})" : ''),
                    'note' => RelatedRecords::deletedNote($existing),
                ]));
            }

            $model::query()->create($attributes);
        });

        return $result;
    }

    /** A supplier cell as the id of the found-or-created supplier. */
    /** @param array<string, mixed> $row */
    protected function supplierId(array $row): ?string
    {
        $supplier = RelatedRecords::text($row['supplier'] ?? null, 'supplier', 191);

        return $supplier === null ? null : RelatedRecords::findOrCreateByName(Supplier::class, $supplier)->getKey();
    }

    /** An optional yes/no cell; a blank cell leaves the column's default. */
    /**
     * @param  array<string, mixed>  $row
     * @return array<string, bool>
     */
    protected function optionalBoolean(array $row, string $column): array
    {
        return RelatedRecords::text($row[$column] ?? null, $column, 20) === null
            ? []
            : [$column => ValueParser::boolean($row[$column], $column)];
    }

    /**
     * The record (live first, then soft-deleted) this row would duplicate, or null.
     *
     * @param  class-string<Model>  $model
     */
    private function existing(string $model, string $name, ?string $manufacturerId, ?string $modelNumber): ?Model
    {
        return $model::query()->withTrashed()
            ->whereRaw('LOWER(name) = ?', [mb_strtolower($name)])
            ->where('manufacturer_id', $manufacturerId)
            ->get()
            ->filter(fn (Model $m) => mb_strtolower($m->model_number ?? '') === mb_strtolower($modelNumber ?? ''))
            ->sortBy(fn (Model $m) => $m->trashed() ? 1 : 0)
            ->first();
    }
}
