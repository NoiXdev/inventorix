<?php

namespace App\Http\Controllers\App;

use App\Http\Controllers\Controller;
use App\Support\Locale\Locales;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Lets the signed-in user switch their own interface language, and a guest pick one for the sign-in pages. */
class LocaleController extends Controller
{
    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'locale' => ['required', 'string', Rule::in(Locales::SUPPORTED)],
        ]);

        // Only ever the caller's own record; any other payload field is ignored.
        $request->user()->forceFill(['locale' => $data['locale']])->save();

        return back();
    }

    /** A guest's choice lives in the session; SetLocale prefers it over the browser language. */
    public function guest(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'locale' => ['required', 'string', Rule::in(Locales::SUPPORTED)],
        ]);

        $request->session()->put(Locales::GUEST_SESSION_KEY, $data['locale']);

        return back();
    }
}
