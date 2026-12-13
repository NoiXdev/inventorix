import { render, screen, fireEvent, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const form = vi.hoisted(() => ({
    data: { file: null as File | null },
    setData: vi.fn(),
    post: vi.fn(),
    reset: vi.fn(),
    processing: false,
    errors: {} as Record<string, string>,
}));
vi.mock('@inertiajs/react', () => ({
    useForm: () => form,
}));

import { ImportDialog } from '../import-dialog';

const columns = [
    { name: 'status', required: true, help: 'A status label name' },
    { name: 'serial', required: false, help: '' },
];

describe('ImportDialog', () => {
    beforeEach(() => {
        form.data = { file: null };
        form.post.mockReset();
        form.setData.mockReset();
    });

    it('renders nothing without canImport', () => {
        const { container } = render(<ImportDialog area="assets" label="assets" columns={columns} canImport={false} />);
        expect(container).toBeEmptyDOMElement();
        expect(screen.queryByRole('button', { name: 'Import' })).not.toBeInTheDocument();
    });

    it('opens with the file field, template link and the columns with required ones marked', () => {
        render(<ImportDialog area="assets" label="assets" columns={columns} canImport />);
        fireEvent.click(screen.getByRole('button', { name: 'Import' }));

        const dialog = screen.getByRole('dialog', { name: 'Import assets' });
        expect(within(dialog).getByLabelText('File')).toBeInTheDocument();
        expect(dialog.querySelector('input[type="file"]')).toHaveAttribute('accept', '.xlsx,.csv');
        expect(within(dialog).getByRole('link', { name: 'Download template' })).toHaveAttribute('href', '/app/assets/import/template');

        const status = within(dialog).getByText('status').closest('li')!;
        expect(within(status).getByText('required')).toBeInTheDocument();
        expect(within(status).getByText('A status label name')).toBeInTheDocument();
        const serial = within(dialog).getByText('serial').closest('li')!;
        expect(within(serial).queryByText('required')).not.toBeInTheDocument();
    });

    it('tells to import locations first on every area but locations', () => {
        const note = 'Import locations first — other imports create unknown locations at the top level.';
        const { unmount } = render(<ImportDialog area="users" label="users" columns={columns} canImport />);
        fireEvent.click(screen.getByRole('button', { name: 'Import' }));
        expect(within(screen.getByRole('dialog', { name: 'Import users' })).getByText(note)).toBeInTheDocument();
        unmount();

        render(<ImportDialog area="locations" label="locations" columns={columns} canImport />);
        fireEvent.click(screen.getByRole('button', { name: 'Import' }));
        expect(within(screen.getByRole('dialog', { name: 'Import locations' })).queryByText(note)).not.toBeInTheDocument();
    });

    it('posts the file to the area import route', () => {
        form.data = { file: new File(['status\nin-use\n'], 'a.csv', { type: 'text/csv' }) };
        render(<ImportDialog area="assets" label="assets" columns={columns} canImport />);
        fireEvent.click(screen.getByRole('button', { name: 'Import' }));

        const dialog = screen.getByRole('dialog', { name: 'Import assets' });
        fireEvent.click(within(dialog).getByRole('button', { name: 'Import' }));

        expect(form.post).toHaveBeenCalledWith('/app/assets/import', expect.objectContaining({ forceFormData: true, preserveScroll: true }));
    });
});
