<?php

namespace App\Listeners;

use App\Models\User;
use App\Support\Locale\Locales;
use Illuminate\Auth\Events\Login;

/**
 * A language picked on the sign-in page becomes the user's own when they have none yet,
 * so the app stays in the language they just chose. A user's existing choice always wins.
 */
class AdoptGuestLocale
{
    public function handle(Login $event): void
    {
        $session = request()->hasSession() ? request()->session() : null;
        $chosen = $session?->pull(Locales::GUEST_SESSION_KEY);

        if ($event->user instanceof User && $event->user->locale === null && is_string($chosen) && Locales::isSupported($chosen)) {
            $event->user->forceFill(['locale' => $chosen])->save();
        }
    }
}
