import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const post = vi.fn();
vi.mock('@inertiajs/react', async () => {
    const { useState } = await import('react');
    return {
        Head: () => null,
        useForm: <T extends Record<string, unknown>>(initial: T) => {
            const [data, setAll] = useState(initial);
            return { data, setData: (k: string, v: unknown) => setAll((d) => ({ ...d, [k]: v })), post: (url: string) => post(url, data), processing: false, errors: {} };
        },
    };
});

import ResetPassword from '../reset-password';

describe('Reset password page', () => {
    it('sets the password for the given email', () => {
        render(<ResetPassword token="t1" email="ada@example.test" />);
        expect(screen.getByRole('heading', { name: 'Set your password' })).toBeInTheDocument();
        expect(screen.getByText('ada@example.test')).toBeInTheDocument();
        fireEvent.change(screen.getByLabelText(/^New password/), { target: { value: 'pw123456' } });
        fireEvent.change(screen.getByLabelText(/^Confirm password/), { target: { value: 'pw123456' } });
        fireEvent.click(screen.getByRole('button', { name: 'Set password' }));
        expect(post).toHaveBeenCalledWith('/app/reset-password', { token: 't1', email: 'ada@example.test', password: 'pw123456', password_confirmation: 'pw123456' });
    });
});
