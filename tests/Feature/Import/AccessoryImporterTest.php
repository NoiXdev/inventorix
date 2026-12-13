<?php

namespace Tests\Feature\Import;

use App\Enums\CategoryType;
use App\Models\Accessory;
use App\Models\Supplier;

class AccessoryImporterTest extends StockImporterTestCase
{
    protected function model(): string
    {
        return Accessory::class;
    }

    protected function area(): string
    {
        return 'accessories';
    }

    protected function categoryType(): CategoryType
    {
        return CategoryType::ACCESSORY;
    }

    public function test_a_full_row_maps_every_column(): void
    {
        $this->upload(
            ['name', 'qty', 'category', 'manufacturer', 'model_number', 'min_amt', 'location', 'supplier', 'purchase_cost', 'requestable', 'notes'],
            [['Mouse', 5, 'Input', 'Logi', 'M-1', 2, 'Store', 'Shop', '1.234,50', 'ja', 'note']],
        )->assertSessionHas('importResult', fn ($r) => $r['imported'] === 1 && $r['failed'] === [] && $r['warnings'] === []);

        $a = Accessory::sole();
        $this->assertSame(5, $a->qty);
        $this->assertSame('M-1', $a->model_number);
        $this->assertSame(2, $a->min_amt);
        $this->assertSame('1234.50', $a->default_purchase_cost);
        $this->assertSame(Supplier::where('name', 'Shop')->value('id'), $a->default_supplier_id);
        $this->assertTrue($a->requestable);
        $this->assertSame('note', $a->notes);
        $this->assertSame('Logi', $a->manufacturer->name);
        $this->assertSame('Store', $a->location->name);
        $this->assertSame('Input', $a->category->name);
    }

    public function test_requestable_defaults_to_false_and_a_negative_cost_fails(): void
    {
        $this->upload(['name', 'qty', 'purchase_cost'], [['A', 1, ''], ['B', 1, '-3']])
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 1 && collect($r['failed'])->pluck('row')->all() === [3]);
        $this->assertFalse(Accessory::sole()->requestable);
    }
}
