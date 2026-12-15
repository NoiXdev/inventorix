<?php

namespace App\Support\Import\Importers;

use App\Enums\CategoryType;
use App\Models\Consumable;
use App\Support\Import\ImportColumn;
use App\Support\Import\RelatedRecords;
use App\Support\Import\ValueParser;

/** Creates consumables: found-or-created category, manufacturer, supplier and location by name. */
class ConsumableImporter extends StockItemImporter
{
    public static function area(): string
    {
        return 'consumables';
    }

    protected function model(): string
    {
        return Consumable::class;
    }

    protected function categoryType(): CategoryType
    {
        return CategoryType::CONSUMABLE;
    }

    public function columns(): array
    {
        return [
            new ImportColumn('name', required: true, help: __('imports.column_help.stock_name')),
            new ImportColumn('qty', required: true, help: __('imports.column_help.qty'), aliases: ['quantity']),
            new ImportColumn('category', help: __('imports.column_help.consumable_category')),
            new ImportColumn('manufacturer', help: __('imports.column_help.created')),
            new ImportColumn('model_number'),
            new ImportColumn('item_no'),
            new ImportColumn('min_amt'),
            new ImportColumn('location', help: __('imports.column_help.location')),
            new ImportColumn('supplier', help: __('imports.column_help.created')),
            new ImportColumn('purchase_date', help: __('imports.column_help.date')),
            new ImportColumn('purchase_cost', help: __('imports.column_help.decimal')),
            new ImportColumn('order_number'),
            new ImportColumn('requestable', help: __('imports.column_help.yes_no_default_no')),
            new ImportColumn('notes'),
        ];
    }

    protected function ownAttributes(array $row): array
    {
        return [
            'item_no' => RelatedRecords::text($row['item_no'] ?? null, 'item_no', 191),
            'supplier_id' => $this->supplierId($row),
            'purchase_date' => ValueParser::date($row['purchase_date'] ?? null, 'purchase_date'),
            'purchase_cost' => RelatedRecords::cost($row['purchase_cost'] ?? null),
            'order_number' => RelatedRecords::text($row['order_number'] ?? null, 'order_number', 191),
            ...$this->optionalBoolean($row, 'requestable'),
        ];
    }
}
