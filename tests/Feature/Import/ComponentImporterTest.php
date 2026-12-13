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

    public function test_number_cells_keep_their_value_and_bad_dates_name_the_column(): void
    {
        $this->upload(['name', 'qty', 'purchase_cost', 'purchase_date'], [['A', 1, 12.075, ''], ['B', 1, 1500, ''], ['C', 1, '', '31.02.2026']])
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 2
                && $r['failed'] === [['row' => 4, 'message' => 'Invalid date in purchase_date: 31.02.2026.']]);

        $this->assertContains(Component::where('name', 'A')->value('purchase_cost'), ['12.07', '12.08']);
        $this->assertSame('1500.00', Component::where('name', 'B')->value('purchase_cost'));
    }
}
