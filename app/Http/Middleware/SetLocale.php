<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Support\Locale\Locales;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Picks the interface language for the request: the signed-in user's own choice (or the
 * default), and for guests their choice on the sign-in page, else the browser's Accept-Language
 * when it names a supported language.
 */
class SetLocale
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        app()->setLocale($user instanceof User ? Locales::forUser($user) : $this->forGuest($request));

        return $next($request);
    }

    private function forGuest(Request $request): string
    {
        $chosen = $request->hasSession() ? $request->session()->get(Locales::GUEST_SESSION_KEY) : null;
        if (is_string($chosen) && Locales::isSupported($chosen)) {
            return $chosen;
        }

        // Only trust the header when one of its languages is ours by primary subtag;
        // getPreferredLanguage() would otherwise fall back to the first supported entry.
        $primaries = array_map(
            fn (string $language) => strtolower(strtok(str_replace('_', '-', $language), '-')),
            $request->getLanguages(),
        );

        if (array_intersect($primaries, Locales::SUPPORTED) === []) {
            return Locales::default();
        }

        $preferred = $request->getPreferredLanguage(Locales::SUPPORTED);

        return Locales::isSupported($preferred) ? $preferred : Locales::default();
    }
}
