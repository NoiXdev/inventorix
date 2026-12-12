import { createInertiaApp, Link, type ResolvedComponent } from '@inertiajs/react';
import { LinkDoorProvider, UiLabelsProvider, type LinkDoor } from '@noix-dev/brix-react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';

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
        createRoot(el).render(
            <UiLabelsProvider labels={{}}>
                <LinkDoorProvider door={linkDoor}>
                    <App {...props} />
                </LinkDoorProvider>
            </UiLabelsProvider>,
        );
    },
    progress: { color: '#18181b' },
});
