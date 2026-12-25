import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/layouts/app-layout', () => ({
    default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('@inertiajs/react', () => ({
    usePage: () => ({ url: '/app/qr-generator', props: {} }),
}));
vi.mock('@/components/qr-print/qr-print-modal', () => ({ QrPrintModal: () => null }));

import { t } from '@/lib/i18n';
import QrGenerator from '../index';

describe('QrGenerator', () => {
    it('download link reflects the amount', () => {
        render(<QrGenerator />);
        expect(screen.getAllByRole('heading', { level: 1, name: 'QR Generator' })).toHaveLength(1);
        const link = screen.getByRole('link', { name: 'Download TXT' });
        expect(link).toHaveAttribute('href', '/app/qr-generator/download?amount=20');
        expect(screen.getByLabelText('Amount')).toHaveValue(20);
        expect(screen.getByRole('button', { name: 'Print labels' })).toBeInTheDocument();
    });

    it('shows the description in the page card', () => {
        const { container } = render(<QrGenerator />);
        const card = container.querySelector('[data-slot="page-card"]') as HTMLElement;
        expect(within(card).getByText(t('qr_generator.description'))).toBeInTheDocument();
        expect(container.querySelectorAll('[data-slot="page-card"]')).toHaveLength(1);
    });
});
