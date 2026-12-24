<?php

namespace Tests\Feature\App;

use Tests\TestCase;

class AppShellPrePaintTest extends TestCase
{
    public function test_pre_paint_restores_the_density_attributes_from_the_picker_keys(): void
    {
        $html = file_get_contents(resource_path('views/app.blade.php'));

        $this->assertStringContainsString("'inventorix.' + key", $html);
        $this->assertStringContainsString("'data-brix-table-density', 'tableDensity'", $html);
        $this->assertStringContainsString("'data-brix-page-density', 'pageDensity'", $html);
    }
}
