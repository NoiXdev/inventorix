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
            new ImportColumn('name', required: true, help: __('imports.column_help.stock_name')),
            new ImportColumn('qty', required: true, help: __('imports.column_help.qty'), aliases: ['quantity']),
            new ImportColumn('category', help: __('imports.column_help.accessory_category')),
            new ImportColumn('manufacturer', help: __('imports.column_help.created')),
            new ImportColumn('model_number'),
            new ImportColumn('min_amt'),
            new ImportColumn('location', help: __('imports.column_help.location')),
            new ImportColumn('supplier', help: __('imports.column_help.created')),
            new ImportColumn('purchase_cost', help: __('imports.column_help.default_cost')),
            new ImportColumn('requestable', help: __('imports.column_help.yes_no_default_no')),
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
