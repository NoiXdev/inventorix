import { act, render, screen, within } from '@testing-library/react';
import { toast } from '@noix-dev/brix-core';
import { ToastHost } from '@noix-dev/brix-react';
import { afterEach, describe, expect, it } from 'vitest';
import { notify } from '../notify';

afterEach(() => toast.clear());

describe('notify', () => {
    it('shows an info message as a plain status toast', async () => {
        render(<ToastHost />);
        act(() => notify.info('Link copied.'));
        expect(within(await screen.findByRole('status')).getByText('Link copied.')).toBeInTheDocument();
    });

    it('shows an error as an alert without the generic second line', async () => {
        render(<ToastHost />);
        act(() => notify.error('Could not delete the user.'));
        const alert = await screen.findByRole('alert');
        expect(within(alert).getByText('Could not delete the user.')).toBeInTheDocument();
        expect(alert).not.toHaveTextContent(/Something went wrong/);
    });
});
