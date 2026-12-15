<?php

namespace Tests\Feature\Locale;

use App\Support\Locale\Formats;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\App;
use Tests\TestCase;

class FormatsTest extends TestCase
{
    public function test_dates_follow_the_current_locale(): void
    {
        $d = Carbon::parse('2026-12-15 08:05:00');

        App::setLocale('de');
        $this->assertSame('15.12.2026', Formats::date($d));
        $this->assertSame('15.12.2026 08:05', Formats::dateTime($d));

        App::setLocale('en');
        $this->assertSame('15/12/2026', Formats::date($d));
        $this->assertSame('15/12/2026 08:05', Formats::dateTime($d));

        $this->assertSame('', Formats::date(null));
        $this->assertSame('', Formats::dateTime(null));
    }

    public function test_money_follows_the_current_locale(): void
    {
        App::setLocale('de');
        $this->assertSame('1.234,50', Formats::money(1234.5));
        $this->assertSame('1.234,50', Formats::money('1234.5'));

        App::setLocale('en');
        $this->assertSame('1,234.50', Formats::money(1234.5));
        $this->assertSame('0.00', Formats::money(0));
        $this->assertSame('', Formats::money(null));
        $this->assertSame('', Formats::money(''));
    }

    public function test_file_sizes_use_the_locale_decimal_separator(): void
    {
        App::setLocale('de');
        $this->assertSame('1,5 MB', Formats::fileSize(1572864));
        $this->assertSame('2 KB', Formats::fileSize(2048));
        $this->assertSame('512 B', Formats::fileSize(512));

        App::setLocale('en');
        $this->assertSame('1.5 MB', Formats::fileSize(1572864));
        $this->assertSame('1.3 KB', Formats::fileSize(1300));
    }
}
