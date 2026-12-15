import { createInertiaApp, Link, type ResolvedComponent } from '@inertiajs/react';
import { LinkDoorProvider, UiLabelsProvider, type LinkDoor } from '@noix-dev/brix-react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import { brixLabels } from '@/lib/brix-labels';
import { isLocale, loadLocale, type Locale } from '@/lib/i18n';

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
        void loadLocale(locale).catch((error: unknown) => console.error(error)).then(() => {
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
