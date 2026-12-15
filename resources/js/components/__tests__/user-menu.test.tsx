import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({
    url: '/app',
    props: { auth: { user: { id: '1', name: 'Ada', email: 'ada@example.com' }, can: {} }, locale: 'de', availableLocales: ['de', 'en'] } as Record<string, unknown>,
}));
const router = vi.hoisted(() => ({ put: vi.fn(), post: vi.fn() }));
vi.mock('@inertiajs/react', () => ({ usePage: () => page, router }));

import { UserMenu } from '../user-menu';

const open = () => {
    const trigger = screen.getByRole('button', { name: /Ada/ });
    fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: 'mouse' });
    if (trigger.getAttribute('aria-expanded') !== 'true') fireEvent.keyDown(trigger, { key: 'Enter' });
};

describe('UserMenu', () => {
    beforeEach(() => { router.put.mockReset(); router.post.mockReset(); });

    it('offers Deutsch and English, each in its own language, with the active one checked', () => {
        render(<UserMenu />);
        open();
        expect(screen.getByRole('menuitemradio', { name: 'Deutsch' })).toHaveAttribute('aria-checked', 'true');
        expect(screen.getByRole('menuitemradio', { name: 'English' })).toHaveAttribute('aria-checked', 'false');
        expect(screen.getByRole('menuitem', { name: 'Log out' })).toBeInTheDocument();
    });

    it('switches the language through PUT /app/locale', () => {
        render(<UserMenu />);
        open();
        fireEvent.click(screen.getByRole('menuitemradio', { name: 'English' }));
        expect(router.put).toHaveBeenCalledWith('/app/locale', { locale: 'en' }, expect.objectContaining({ onSuccess: expect.any(Function) }));
    });
});
