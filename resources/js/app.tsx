import { createInertiaApp, Link, router, type ResolvedComponent } from '@inertiajs/react';
import { LinkDoorProvider, UiLabelsProvider, type LinkDoor } from '@noix-dev/brix-react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import { brixLabels } from '@/lib/brix-labels';
import { currentLocale, isLocale, loadLocale, needsLocaleReload, type Locale } from '@/lib/i18n';

/** Set before a locale reload, so a dictionary that still does not match never reloads in a loop. */
const RELOADED_FOR = 'inventorix.localeReload';

// Every Brix link (nav rows, breadcrumbs, back links, toast links) goes through Inertia's Link.
const linkDoor: LinkDoor = { component: Link, prop: 'href' };

createInertiaApp({
    title: (title) => (title ? `${title} · Inventorix` : 'Inventorix'),
    resolve: (name) =>
        resolvePageComponent<ResolvedComponent>(
            `./pages/${name}.tsx`,
            import.meta.glob<ResolvedComponent>([
                './pages/**/*.tsx',
                '!./pages/**/__tests__/**',
                '!./pages/**/*.test.tsx',
            ]),
        ),
    setup({ el, App, props }) {
        // Inertia hands setup the initial page it read from the DOM (`script[data-page]`); its shared
        // `locale` decides the dictionary, which must be loaded before anything calls t().
        const shared: unknown = props.initialPage?.props?.locale;
        const locale: Locale = isLocale(shared) ? shared : 'de';
        document.documentElement.lang = locale;
        // If the dictionary fails to load the app still renders, showing keys instead of a blank page.
        void loadLocale(locale).then(() => sessionStorage.removeItem(RELOADED_FOR), (error: unknown) => console.error(error)).then(() => {
            // A visit can bring a page in another locale (login, logout, a changed own or default
            // language): the loaded dictionary no longer fits, so the page reloads to load the right one.
            router.on('navigate', (event) => {
                const next: unknown = event.detail.page.props.locale;
                if (!needsLocaleReload(next, currentLocale()) || sessionStorage.getItem(RELOADED_FOR) === next) return;
                sessionStorage.setItem(RELOADED_FOR, next as string);
                window.location.reload();
            });
            createRoot(el).render(
                <UiLabelsProvider labels={brixLabels()}>
                    <LinkDoorProvider door={linkDoor}>
                        <App {...props} />
                    </LinkDoorProvider>
                </UiLabelsProvider>,
            );
        });
    },
    progress: { color: '#18181b' },
});
