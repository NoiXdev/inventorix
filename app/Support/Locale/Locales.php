<?php

namespace App\Support\Locale;

use App\Models\User;
use App\Settings\GeneralSettings;

/** The interface languages and how one is picked for a user. */
final class Locales
{
    public const SUPPORTED = ['de', 'en'];

    /** BCP 47 tags for number and date formatting. */
    private const INTL_TAGS = ['de' => 'de-DE', 'en' => 'en-GB'];

    public static function isSupported(?string $locale): bool
    {
        return in_array($locale, self::SUPPORTED, true);
    }

    /** The instance default from the general settings, falling back to `app.default_locale`. */
    public static function default(): string
    {
        $setting = app(GeneralSettings::class)->default_locale ?? null;

        if (self::isSupported($setting)) {
            return $setting;
        }

        $config = config('app.default_locale');

        return self::isSupported($config) ? $config : self::SUPPORTED[0];
    }

    /** The user's own choice, or the default when they have none (or there is no user). */
    public static function forUser(?User $user): string
    {
        $locale = $user?->locale;

        return self::isSupported($locale) ? $locale : self::default();
    }

    public static function intlTag(string $locale): string
    {
        return self::INTL_TAGS[$locale] ?? self::INTL_TAGS[self::default()];
    }
}
