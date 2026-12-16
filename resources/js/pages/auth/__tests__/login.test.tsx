import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const post = vi.fn();
const put = vi.fn();
const page = vi.hoisted(() => ({ props: { flash: { error: null as string | null } } }));
vi.mock('@inertiajs/react', async () => {
    const { useState } = await import('react');
    return {
        Head: () => null,
        router: { put: (...args: unknown[]) => put(...args) },
        usePage: () => page,
        useForm: <T extends Record<string, unknown>>(initial: T) => {
            const [data, setAll] = useState(initial);
            return { data, setData: (k: string, v: unknown) => setAll((d) => ({ ...d, [k]: v })), post: (url: string) => post(url, data), processing: false, errors: {} };
        },
    };
});

import Login from '../login';

describe('Login page', () => {
    beforeEach(() => { post.mockClear(); put.mockClear(); page.props.flash.error = null; });

    it('signs in with email and password', () => {
        render(<Login entraEnabled={false} />);
        expect(screen.getByRole('heading', { name: 'Sign in', level: 1 })).toBeInTheDocument();
        const email = screen.getByLabelText(/Email/);
        const password = screen.getByLabelText(/Password/);
        expect(email).toHaveAttribute('autocomplete', 'username');
        expect(password).toHaveAttribute('autocomplete', 'current-password');
        fireEvent.change(email, { target: { value: 'ada@example.test' } });
        fireEvent.change(password, { target: { value: 'secret' } });
        fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
        expect(post).toHaveBeenCalledWith('/app/login', expect.objectContaining({ email: 'ada@example.test', password: 'secret' }));
        expect(screen.queryByRole('link', { name: 'Sign in with Microsoft' })).not.toBeInTheDocument();
    });

    it('sends remember me when ticked', () => {
        render(<Login entraEnabled={false} />);
        const remember = screen.getByRole('checkbox', { name: 'Remember me' });
        expect(remember).toHaveAttribute('aria-checked', 'false');
        fireEvent.click(remember);
        fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
        expect(post).toHaveBeenCalledWith('/app/login', expect.objectContaining({ remember: true }));
    });

    it('offers Microsoft sign-in and shows a flash error', () => {
        page.props.flash.error = 'Your account is disabled.';
        render(<Login entraEnabled />);
        expect(screen.getByRole('link', { name: 'Sign in with Microsoft' })).toHaveAttribute('href', '/auth/microsoft/redirect');
        expect(screen.getByRole('alert')).toHaveTextContent('Your account is disabled.');
    });

    it('offers a language choice that saves it for the guest', () => {
        render(<Login entraEnabled={false} />);
        // Tests run in English: choosing it again is a no-op, choosing German saves it.
        fireEvent.click(screen.getByRole('radio', { name: 'English' }));
        expect(put).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole('radio', { name: 'Deutsch' }));
        expect(put).toHaveBeenCalledWith('/app/guest-locale', { locale: 'de' }, expect.anything());
    });
});
