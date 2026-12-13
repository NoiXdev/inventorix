<?php

namespace Tests\Unit\Import;

use App\Enums\CategoryType;
use App\Models\Category;
use App\Support\Import\RelatedRecords;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RelatedRecordsTest extends TestCase
{
    use RefreshDatabase;

    public function test_finds_by_name_case_insensitively_within_the_scope(): void
    {
        $asset = Category::create(['name' => 'Laptops', 'category_type' => CategoryType::ASSET]);

        $found = RelatedRecords::findOrCreateByName(Category::class, ' laptops ', ['category_type' => CategoryType::ASSET]);
        $this->assertTrue($found->is($asset));
    }

    public function test_a_same_name_record_of_another_scope_is_not_reused(): void
    {
        $asset = Category::create(['name' => 'Laptops', 'category_type' => CategoryType::ASSET]);

        $license = RelatedRecords::findOrCreateByName(Category::class, 'Laptops', ['category_type' => CategoryType::LICENSE]);

        $this->assertFalse($license->is($asset));
        $this->assertSame(CategoryType::LICENSE, $license->category_type);
        $this->assertSame(2, Category::where('name', 'Laptops')->count());
    }
}
