<?php

namespace Tests\Feature\Import;

use App\Enums\CategoryType;
use App\Models\Component;
use App\Models\Supplier;

class ComponentImporterTest extends StockImporterTestCase
{
    protected function model(): string
    {
        return Component::class;
    }

    protected function area(): string
    {
        return 'components';
    }

    protected function categoryType(): CategoryType
    {
        return CategoryType::COMPONENT;
    }

    public function test_a_full_row_maps_every_column(): void
    {
        $this->upload(
            ['name', 'qty', 'category', 'manufacturer', 'model_number', 'serial', 'min_amt', 'location', 'supplier', 'order_number', 'purchase_date', 'purchase_cost', 'notes'],
            [['RAM', 8, 'Memory', 'Kingston', 'K-1', 'SN007', 2, 'Store', 'Shop', 'PO-1', '2026-02-03', '49,90', 'note']],
        )->assertSessionHas('importResult', fn ($r) => $r['imported'] === 1 && $r['failed'] === []);

        $c = Component::sole();
        $this->assertSame(8, $c->qty);
        $this->assertSame('SN007', $c->serial);
        $this->assertSame('2026-02-03', $c->purchase_date->toDateString());
        $this->assertSame('49.90', $c->purchase_cost);
        $this->assertSame('PO-1', $c->order_number);
        $this->assertSame(Supplier::where('name', 'Shop')->value('id'), $c->supplier_id);
        $this->assertSame(2, $c->min_amt);
        $this->assertSame('note', $c->notes);
    }
}
