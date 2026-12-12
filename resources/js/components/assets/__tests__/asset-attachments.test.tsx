import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/hooks/use-can', () => ({ useCan: () => () => true }));
const del = vi.hoisted(() => vi.fn());
vi.mock('@inertiajs/react', async () => {
    const actual = await vi.importActual<object>('@inertiajs/react');
    return { ...actual, router: { delete: del } };
});

import { ConfirmProvider } from '@/hooks/use-confirm';
import { AssetAttachments } from '../asset-attachments';

const base = { assetId: 'a1', categoryOptions: [{ value: 'foto', label: 'Foto' }] };

describe('AssetAttachments', () => {
    it('renders image attachments as thumbnails', () => {
        render(<AssetAttachments {...base} attachments={[
            { id: 'i1', type: 'image', category_label: 'Foto', title: 'Front', note: null, original_name: 'front.jpg', size: 1000, size_label: '1000 B', uploaded_by_name: 'Ada', created_at: '2025-01-01 10:00:00', url: 'http://x/open/i1' },
        ]} />);
        const img = screen.getByRole('img');
        expect(img).toHaveAttribute('src', 'http://x/open/i1');
    });

    it('renders non-image attachments as rows with an Open link', () => {
        render(<AssetAttachments {...base} attachments={[
            { id: 'd1', type: 'document', category_label: 'Dokument', title: 'Manual', note: 'Handle with care', original_name: 'manual.pdf', size: 2048, size_label: '2 KB', uploaded_by_name: 'Ada', created_at: '2025-01-01 10:00:00', url: 'http://x/open/d1' },
        ]} />);
        expect(screen.getByText('manual.pdf')).toBeInTheDocument();
        expect(screen.getByText('Handle with care')).toBeInTheDocument();
        const open = screen.getByRole('link', { name: /open/i });
        expect(open).toHaveAttribute('href', 'http://x/open/d1');
    });

    it('shows an empty state when there are no attachments', () => {
        render(<AssetAttachments {...base} attachments={[]} />);
        expect(screen.getByText(/no attachments/i)).toBeInTheDocument();
    });

    it('renders the passed category option label in the SelectField', () => {
        render(<AssetAttachments {...base} attachments={[]} />);
        expect(screen.getByText('Foto')).toBeInTheDocument();
    });

    it('takes several files and lists each picked one', () => {
        const { container } = render(<AssetAttachments {...base} attachments={[]} />);
        expect(screen.getByLabelText('Files')).toBeInTheDocument();
        const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
        expect(input).toHaveAttribute('multiple');
        expect(screen.getByRole('button', { name: 'Upload' })).toBeDisabled();
        fireEvent.change(input, { target: { files: [new File(['a'], 'a.pdf'), new File(['b'], 'b.pdf')] } });
        expect(screen.getByText('a.pdf')).toBeInTheDocument();
        expect(screen.getByText('b.pdf')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Upload' })).toBeEnabled();
    });

    it('deletes an attachment only after the question is confirmed', async () => {
        render(<><ConfirmProvider /><AssetAttachments {...base} attachments={[
            { id: 'd1', type: 'document', category_label: null, title: null, note: null, original_name: 'manual.pdf', size: 2048, size_label: '2 KB', uploaded_by_name: null, created_at: null, url: 'http://x/open/d1' },
        ]} /></>);
        fireEvent.click(screen.getByRole('button', { name: 'Delete manual.pdf' }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete this attachment?' });
        expect(del).not.toHaveBeenCalled();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
        await vi.waitFor(() => expect(del).toHaveBeenCalledWith('/app/assets/a1/attachments/d1'));
    });

    it('removes only the one of two picked files with the same name and size', () => {
        const { container } = render(<AssetAttachments {...base} attachments={[]} />);
        const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
        fireEvent.change(input, { target: { files: [new File(['a'], 'scan.pdf'), new File(['b'], 'scan.pdf')] } });
        expect(screen.getAllByText('scan.pdf')).toHaveLength(2);
        fireEvent.click(screen.getAllByRole('button', { name: /remove/i })[0]);
        expect(screen.getAllByText('scan.pdf')).toHaveLength(1);
        expect(screen.getByRole('button', { name: 'Upload' })).toBeEnabled();
    });
});
