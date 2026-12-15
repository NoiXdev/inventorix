<?php

namespace App\Support\Locale;

use Carbon\CarbonInterface;
use Illuminate\Support\Facades\App;

/**
 * Server-side date and number formatting for the current app locale
 * (de → 15.12.2026 / 1.234,50, en → 15/12/2026 / 1,234.50). Mails and PDFs
 * render inside the recipient's locale, so these follow it. No currency symbol.
 */
final class Formats
{
    private const DATE = ['de' => 'd.m.Y', 'en' => 'd/m/Y'];

    /** [decimal separator, thousands separator] */
    private const NUMBER = ['de' => [',', '.'], 'en' => ['.', ',']];

    public static function date(?CarbonInterface $date): string
    {
        return $date?->format(self::DATE[self::locale()]) ?? '';
    }

    public static function dateTime(?CarbonInterface $date): string
    {
        return $date?->format(self::DATE[self::locale()].' H:i') ?? '';
    }

    public static function money(float|string|null $amount): string
    {
        if ($amount === null || $amount === '' || ! is_numeric($amount)) {
            return '';
        }
        [$decimal, $thousands] = self::NUMBER[self::locale()];

        return number_format((float) $amount, 2, $decimal, $thousands);
    }

    private static function locale(): string
    {
        $locale = App::getLocale();

        return Locales::isSupported($locale) ? $locale : Locales::default();
    }
}
