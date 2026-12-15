import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import de from '@/lang/de.json';
import en from '@/lang/en.json';
import { useDictionary } from '@/lib/i18n';

const page = vi.hoisted(() => ({ props: { flash: { error: null as string | null } } }));
vi.mock('@inertiajs/react', () => ({
    Head: () => null,
    usePage: () => page,
    useForm: (initial: Record<string, unknown>) => ({ data: initial, setData: vi.fn(), post: vi.fn(), processing: false, errors: {} }),
}));

import Login from '@/pages/auth/login';
import { navGroups } from '@/config/nav';

afterEach(() => useDictionary('en', en));

describe('German shell', () => {
    it('renders the sign-in page and the brand claim in German', () => {
        useDictionary('de', de);
        render(<Login entraEnabled />);
        expect(screen.getByRole('heading', { level: 1, name: 'Anmelden' })).toBeInTheDocument();
        expect(screen.getByText('Jedes Asset an einem Ort.')).toBeInTheDocument();
        expect(screen.getByText('Mit Microsoft anmelden')).toBeInTheDocument();
    });

    it('translates the navigation labels when they are read, not when the module loads', () => {
        useDictionary('de', de);
        expect(navGroups[0].label).toBe('Übersicht');
        expect(navGroups.flatMap((g) => g.items).map((i) => i.label)).toContain('Meine Gegenstände');
    });
});
