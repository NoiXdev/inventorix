<?php

namespace App\Support\Import\Importers;

use App\Enums\CategoryType;
use App\Models\Accessory;
use App\Support\Import\ImportColumn;
use App\Support\Import\RelatedRecords;

/** Creates accessories: found-or-created category, manufacturer, supplier and location by name. */
class AccessoryImporter extends StockItemImporter
{
    public static function area(): string
    {
        return 'accessories';
    }

    protected function model(): string
    {
        return Accessory::class;
    }

    protected function categoryType(): CategoryType
    {
        return CategoryType::ACCESSORY;
    }

    public function columns(): array
    {
        return [
            new ImportColumn('name', required: true, help: 'The same name, manufacturer and model number fails the row.'),
            new ImportColumn('qty', required: true, help: 'Quantity, at least 1.', aliases: ['quantity']),
            new ImportColumn('category', help: 'Created as an accessory category when none matches.'),
            new ImportColumn('manufacturer', help: 'Created when none matches.'),
            new ImportColumn('model_number'),
            new ImportColumn('min_amt'),
            new ImportColumn('location', help: 'A name or a path like "Building A / Lager"; created at the top level when none matches.'),
            new ImportColumn('supplier', help: 'Created when none matches.'),
            new ImportColumn('purchase_cost', help: 'Default cost; a comma or a dot as decimal separator.'),
            new ImportColumn('requestable', help: 'yes/no; blank keeps the default (no).'),
            new ImportColumn('notes'),
        ];
    }

    protected function ownAttributes(array $row): array
    {
        return [
            'default_supplier_id' => $this->supplierId($row),
            'default_purchase_cost' => RelatedRecords::cost($row['purchase_cost'] ?? null),
            ...$this->optionalBoolean($row, 'requestable'),
        ];
    }
}
