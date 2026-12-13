<?php

namespace Tests\Feature\Import;

use App\Enums\CategoryType;
use App\Models\Consumable;
use App\Models\Supplier;

class ConsumableImporterTest extends StockImporterTestCase
{
    protected function model(): string
    {
        return Consumable::class;
    }

    protected function area(): string
    {
        return 'consumables';
    }

    protected function categoryType(): CategoryType
    {
        return CategoryType::CONSUMABLE;
    }

    public function test_a_full_row_maps_every_column(): void
    {
        $this->upload(
            ['name', 'qty', 'category', 'manufacturer', 'model_number', 'item_no', 'min_amt', 'location', 'supplier', 'purchase_date', 'purchase_cost', 'order_number', 'requestable', 'notes'],
            [['Toner', 4, 'Print', 'HP', 'T-9', '0042', 1, 'Store', 'Shop', '31.01.2026', '19,99', 'PO-7', 'yes', 'note']],
        )->assertSessionHas('importResult', fn ($r) => $r['imported'] === 1 && $r['failed'] === []);

        $c = Consumable::sole();
        $this->assertSame(4, $c->qty);
        $this->assertSame('0042', $c->item_no);
        $this->assertSame('2026-01-31', $c->purchase_date->toDateString());
        $this->assertSame('19.99', $c->purchase_cost);
        $this->assertSame('PO-7', $c->order_number);
        $this->assertSame(Supplier::where('name', 'Shop')->value('id'), $c->supplier_id);
        $this->assertTrue($c->requestable);
        $this->assertSame(1, $c->min_amt);
    }

    public function test_an_invalid_date_fails_the_row(): void
    {
        $this->upload(['name', 'qty', 'purchase_date'], [['A', 1, '2026-13-40'], ['B', 1, '2026-02-03']])
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 1 && collect($r['failed'])->pluck('row')->all() === [2]);
    }
}
