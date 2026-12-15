<?php

namespace App\Support\Import\Importers;

use App\Enums\CategoryType;
use App\Models\Component;
use App\Support\Import\ImportColumn;
use App\Support\Import\RelatedRecords;
use App\Support\Import\ValueParser;

/** Creates components: found-or-created category, manufacturer, supplier and location by name. */
class ComponentImporter extends StockItemImporter
{
    public static function area(): string
    {
        return 'components';
    }

    protected function model(): string
    {
        return Component::class;
    }

    protected function categoryType(): CategoryType
    {
        return CategoryType::COMPONENT;
    }

    public function columns(): array
    {
        return [
            new ImportColumn('name', required: true, help: __('imports.column_help.stock_name')),
            new ImportColumn('qty', required: true, help: __('imports.column_help.qty'), aliases: ['quantity']),
            new ImportColumn('category', help: __('imports.column_help.component_category')),
            new ImportColumn('manufacturer', help: __('imports.column_help.created')),
            new ImportColumn('model_number'),
            new ImportColumn('serial'),
            new ImportColumn('min_amt'),
            new ImportColumn('location', help: __('imports.column_help.location')),
            new ImportColumn('supplier', help: __('imports.column_help.created')),
            new ImportColumn('order_number'),
            new ImportColumn('purchase_date', help: __('imports.column_help.date')),
            new ImportColumn('purchase_cost', help: __('imports.column_help.decimal')),
            new ImportColumn('notes'),
        ];
    }

    protected function ownAttributes(array $row): array
    {
        return [
            'serial' => RelatedRecords::text($row['serial'] ?? null, 'serial', 191),
            'supplier_id' => $this->supplierId($row),
            'order_number' => RelatedRecords::text($row['order_number'] ?? null, 'order_number', 191),
            'purchase_date' => ValueParser::date($row['purchase_date'] ?? null, 'purchase_date'),
            'purchase_cost' => RelatedRecords::cost($row['purchase_cost'] ?? null),
        ];
    }
}
