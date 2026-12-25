import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', () => ({
    Link: ({ href, children, ...rest }: any) => <a href={href} {...rest}>{children}</a>,
    usePage: () => ({ url: '/app/handovers/h1', props: {} }),
}));
// Like the real layout, the stand-in draws its own heading only while the page keeps the layout's header.
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, pageHeader = true, children }: { title: string; pageHeader?: boolean; children: React.ReactNode }) => (
        <div>{pageHeader && <h1>{title}</h1>}{children}</div>
    ),
}));

import HandoverShow from '../show';

const handover = {
    id: 'h1', type_label: 'Issue', recipient_name: 'Ada Lovelace', recipient_email: 'ada@x.test', recipient_kind_label: 'Internal',
    accessories: 'Charger', condition_notes: null, terms_text: 'Terms', created_by_name: 'Admin', signed_at: '2025-03-01 12:00',
    pdf_ready: true, pdf_url: '/app/handovers/h1/pdf',
};
const assets = [{ id: 'a1', label: 'Laptop (INV-1)', state_from: 'Storage', state_to: 'In use' }];

/** Brix tabs switch on mouse down (Radix), so a test presses and clicks. */
const openTab = (name: string | RegExp) => {
    const tab = screen.getByRole('tab', { name });
    fireEvent.mouseDown(tab);
    fireEvent.click(tab);
};

/** The value (`dd`) of a fact by its label (`dt`). */
const fact = (label: string) => screen.getByText(label, { selector: 'dt' }).nextElementSibling as HTMLElement;

describe('HandoverShow', () => {
    it('shows the handover facts, its type and the PDF download', () => {
        render(<HandoverShow handover={handover} assets={assets} />);
        expect(screen.getAllByRole('heading', { level: 1, name: 'Ada Lovelace' })).toHaveLength(1);
        expect(screen.getByText('Issue')).toBeInTheDocument();
        const pdf = screen.getByRole('link', { name: 'Download PDF' });
        expect(pdf.tagName).toBe('A');
        expect(pdf).toHaveAttribute('href', '/app/handovers/h1/pdf');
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

    it('opens on the overview, with the assets in the second tab', () => {
        render(<HandoverShow handover={handover} assets={assets} />);
        const tabs = screen.getAllByRole('tab');
        expect(tabs[0]).toHaveTextContent('Overview');
        expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
        expect(tabs[1]).toHaveTextContent(/^Assets/);
        expect(tabs[1]).toHaveTextContent('1');
        expect(fact('Recipient')).toBeInTheDocument();
        expect(screen.queryByRole('table')).not.toBeInTheDocument();
        openTab(/^Assets/);
        expect(screen.getByRole('table')).toBeInTheDocument();
    });

    it('lists the assets with their state change', () => {
        render(<HandoverShow handover={handover} assets={assets} />);
        openTab(/^Assets/);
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
