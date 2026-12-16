<?php

namespace App\Support\Locale;

use App\Models\User;
use App\Settings\GeneralSettings;
use Closure;
use Illuminate\Support\Facades\App;
use Spatie\LaravelSettings\Exceptions\MissingSettings;

/** The interface languages and how one is picked for a user. */
final class Locales
{
    public const SUPPORTED = ['de', 'en'];

    /** Session key for a guest's language choice on the sign-in pages. */
    public const GUEST_SESSION_KEY = 'guest_locale';

    /** BCP 47 tags for number and date formatting. */
    private const INTL_TAGS = ['de' => 'de-DE', 'en' => 'en-GB'];

    public static function isSupported(?string $locale): bool
    {
        return in_array($locale, self::SUPPORTED, true);
    }

    /**
     * The instance default from the general settings. Falls back to `app.default_locale` when the
     * setting is empty or unsupported, or not stored yet (MissingSettings, e.g. before its
     * settings migration has run), and to the first supported locale after that.
     */
    public static function default(): string
    {
        try {
            $setting = app(GeneralSettings::class)->default_locale ?? null;
        } catch (MissingSettings) {
            $setting = null;
        }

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

    /**
     * Run the callback with the app locale set to $locale, restoring the previous one afterwards.
     * CLI, queue and scheduler runs use APP_LOCALE, so documents set their locale explicitly.
     *
     * @template T
     *
     * @param  Closure(): T  $callback
     * @return T
     */
    public static function using(string $locale, Closure $callback): mixed
    {
        $original = App::getLocale();

        try {
            App::setLocale($locale);

            return $callback();
        } finally {
            App::setLocale($original);
        }
    }

    public static function intlTag(string $locale): string
    {
        return self::INTL_TAGS[$locale] ?? self::INTL_TAGS[self::default()];
    }
}
