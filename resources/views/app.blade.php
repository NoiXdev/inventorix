<!DOCTYPE html>
<html lang="en" data-brix-theme="noix" class="h-full">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title inertia>{{ config('app.name', 'Inventorix') }}</title>
    <script>
        (function () {
            const a = localStorage.getItem('appearance') || 'system';
            const dark = a === 'dark' || (a === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
            document.documentElement.classList.toggle('dark', dark);
        })();
        // Densities, from the keys Brix's AppearancePicker writes with storagePrefix "inventorix"
        // (appearanceBootScript: <prefix>.tableDensity, <prefix>.pageDensity). Normal sets nothing.
        (function () {
            try {
                const set = function (attr, key, allowed) {
                    const v = localStorage.getItem('inventorix.' + key);
                    if (allowed.indexOf(v) !== -1) document.documentElement.setAttribute(attr, v);
                };
                set('data-brix-table-density', 'tableDensity', ['comfortable', 'compact', 'dense']);
                set('data-brix-page-density', 'pageDensity', ['compact', 'dense']);
            } catch (e) {}
        })();
    </script>
    @viteReactRefresh
    @vite(['resources/css/app-inertia.css', 'resources/js/app.tsx'])
    @inertiaHead
</head>
<body class="h-full bg-background text-foreground antialiased">
    @inertia
</body>
</html>
