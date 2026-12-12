import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', () => ({
    Link: ({ href, children, ...rest }: any) => <a href={href} {...rest}>{children}</a>,
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, badges, actions, children }: { title: string; badges?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode }) => (
        <div><h1>{title}</h1>{badges}{actions}{children}</div>
    ),
}));

import HandoverShow from '../show';

const handover = {
    id: 'h1', type_label: 'Issue', recipient_name: 'Ada Lovelace', recipient_email: 'ada@x.test', recipient_kind_label: 'Internal',
    accessories: 'Charger', condition_notes: null, terms_text: 'Terms', created_by_name: 'Admin', signed_at: '2025-03-01 12:00',
    pdf_ready: true, pdf_url: '/app/handovers/h1/pdf',
};
const assets = [{ id: 'a1', label: 'Laptop (INV-1)', state_from: 'Storage', state_to: 'In use' }];

/** The value (`dd`) of a fact by its label (`dt`). */
const fact = (label: string) => screen.getByText(label, { selector: 'dt' }).nextElementSibling as HTMLElement;

describe('HandoverShow', () => {
    it('shows the handover facts, its type and the PDF download', () => {
        render(<HandoverShow handover={handover} assets={assets} />);
        expect(screen.getAllByRole('heading', { level: 1, name: 'Handover' })).toHaveLength(1);
        expect(screen.getByText('Issue')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Download PDF' })).toHaveAttribute('href', '/app/handovers/h1/pdf');
        expect(fact('Recipient')).toHaveTextContent('Ada Lovelace (Internal)');
        expect(fact('Email')).toHaveTextContent('ada@x.test');
        expect(fact('Signed')).toHaveTextContent('2025-03-01 12:00');
        expect(fact('Accessories')).toHaveTextContent('Charger');
        expect(fact('Condition')).toHaveTextContent('Not set');
    });

    it('shows a long multi-line condition note in full, wrapped', () => {
        const note = 'Scratch on the lid, about two centimetres long, next to the hinge on the left side\nBattery holds 80 percent\nCharger cable frayed near the plug';
        render(<HandoverShow handover={{ ...handover, condition_notes: note }} assets={assets} />);
        const value = within(fact('Condition')).getByText(/Scratch on the lid/);
        expect(value.textContent).toBe(note);
        expect(value).toHaveClass('whitespace-pre-line');
        expect(value).not.toHaveClass('truncate');
    });

    it('lists the assets with their state change', () => {
        render(<HandoverShow handover={handover} assets={assets} />);
        const row = within(screen.getByRole('table')).getByRole('row', { name: /Laptop \(INV-1\)/ });
        expect(row).toHaveTextContent('Storage');
        expect(row).toHaveTextContent('In use');
    });

    it('says the PDF is generating while it is not ready', () => {
        render(<HandoverShow handover={{ ...handover, pdf_ready: false, pdf_url: null }} assets={assets} />);
        expect(screen.queryByRole('link', { name: 'Download PDF' })).not.toBeInTheDocument();
        expect(screen.getByText('PDF is generating…')).toBeInTheDocument();
    });
});
