<?php

use App\Http\Middleware\ApplyRuntimeSettings;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\SecureHeaders;
use App\Http\Middleware\SetLocale;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Trust the reverse proxy / load balancer so X-Forwarded-Proto is honored.
        // Required for signed URLs (e.g. email verification) to validate as https in prod.
        $middleware->trustProxies(at: '*');

        $middleware->web(append: [
            SetLocale::class,
            ApplyRuntimeSettings::class,
            SecureHeaders::class,
            HandleInertiaRequests::class,
        ]);

        // Filament is gone; every unauthenticated request now goes to the
        // Inertia app's own login page.
        $middleware->redirectGuestsTo(fn () => route('app.login'));

        // The acceptance link is signed; the signature is the credential, so
        // a CSRF token adds nothing and would fail for long-open pages.
        $middleware->validateCsrfTokens(except: ['acceptance/*']);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Never keep a license's product key in the session after a failed form.
        $exceptions->dontFlash(['product_key']);

        // A 403 inside the app gets the in-app forbidden page instead of the
        // bare error response: on an Inertia visit, and on a page load (a
        // bookmark, the address bar, a reload) by a signed-in user. JSON
        // requests and everything outside /app keep Laravel's default.
        $exceptions->respond(function (Response $response, Throwable $e, Request $request) {
            if ($response->getStatusCode() !== 403) {
                return $response;
            }

            if ($request->header('X-Inertia')) {
                return Inertia::render('errors/forbidden')->toResponse($request)
                    ->setStatusCode(403)
                    ->header('X-Inertia', 'true')
                    ->header('Vary', 'X-Inertia');
            }

            if ($request->is('app', 'app/*') && $request->user() && ! $request->expectsJson()) {
                return Inertia::render('errors/forbidden')->toResponse($request)
                    ->setStatusCode(403)
                    ->header('Vary', 'X-Inertia');
            }

            return $response;
        });
    })->create();
