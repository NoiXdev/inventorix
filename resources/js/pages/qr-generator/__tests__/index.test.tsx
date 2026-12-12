import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, actions, children }: { title: string; actions?: React.ReactNode; children: React.ReactNode }) => (
        <div><h1>{title}</h1>{actions}{children}</div>
    ),
}));
vi.mock('@/components/qr-print/qr-print-modal', () => ({ QrPrintModal: () => null }));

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
});
