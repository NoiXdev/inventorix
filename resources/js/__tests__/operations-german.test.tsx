import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import de from '@/lang/de.json';
import en from '@/lang/en.json';
import { useDictionary } from '@/lib/i18n';

vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, actions, children }: { title: string; actions?: React.ReactNode; children: React.ReactNode }) => (
        <div><h1>{title}</h1>{actions}{children}</div>
    ),
}));
vi.mock('@/components/qr-print/qr-print-modal', () => ({ QrPrintModal: () => null }));

import QrGenerator from '@/pages/qr-generator/index';
import { statusTypeLabel } from '@/components/assets/status-badge';

afterEach(() => useDictionary('en', en));

describe('German assets and operations', () => {
    it('renders the QR generator in German', () => {
        useDictionary('de', de);
        render(<QrGenerator />);
        expect(screen.getByRole('heading', { level: 1, name: 'QR-Generator' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'TXT herunterladen' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Etiketten drucken' })).toBeInTheDocument();
    });

    it('translates status types when they are read, not when the module loads', () => {
        useDictionary('de', de);
        expect(statusTypeLabel('deployable')).toBe('Einsatzbereit');
    });
});
