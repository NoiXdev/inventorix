import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', () => ({
    useForm: (initial: Record<string, unknown>) => ({ data: initial, setData: vi.fn(), post: vi.fn(), processing: false, errors: {} }),
    router: { reload: vi.fn() },
}));

import { CheckoutDialogs } from '../checkout-dialogs';

describe('CheckoutDialogs', () => {
    it('disables check-out with the blocker as its description', () => {
        render(<CheckoutDialogs assetId="a1" checkedOut={false} blocker="The status is not deployable" />);
        const button = screen.getByRole('button', { name: /Check out/ });
        expect(button).toBeDisabled();
        expect(button).toHaveAccessibleDescription('The status is not deployable');
    });

    it('offers check-in for a checked-out asset', () => {
        render(<CheckoutDialogs assetId="a1" checkedOut blocker="The status is not deployable" />);
        expect(screen.getByRole('button', { name: /Check in/ })).toBeEnabled();
    });
});
