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
            new ImportColumn('name', required: true, help: 'The same name, manufacturer and model number fails the row.'),
            new ImportColumn('qty', required: true, help: 'Quantity, at least 1.', aliases: ['quantity']),
            new ImportColumn('category', help: 'Created as a consumable category when none matches.'),
            new ImportColumn('manufacturer', help: 'Created when none matches.'),
            new ImportColumn('model_number'),
            new ImportColumn('item_no'),
            new ImportColumn('min_amt'),
            new ImportColumn('location', help: 'A name or a path like "Building A / Lager"; created at the top level when none matches.'),
            new ImportColumn('supplier', help: 'Created when none matches.'),
            new ImportColumn('purchase_date', help: 'YYYY-MM-DD or DD.MM.YYYY.'),
            new ImportColumn('purchase_cost', help: 'A comma or a dot as decimal separator.'),
            new ImportColumn('order_number'),
            new ImportColumn('requestable', help: 'yes/no; blank keeps the default (no).'),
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
