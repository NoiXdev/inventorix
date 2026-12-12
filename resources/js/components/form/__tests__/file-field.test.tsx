import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi, beforeAll } from 'vitest';
import { FileField } from '../file-field';

// happy-dom has no object-URL implementation; the preview only needs a string back and a revoke.
beforeAll(() => {
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
});

const png = () => new File(['x'], 'logo.png', { type: 'image/png' });
const fileInput = (container: HTMLElement) => container.querySelector<HTMLInputElement>('input[type="file"]')!;

describe('FileField', () => {
    it('reports the picked file to the caller', () => {
        const onChange = vi.fn();
        const { container } = render(<FileField id="image" label="Logo" value={null} onChange={onChange} />);

        const file = png();
        fireEvent.change(fileInput(container), { target: { files: [file] } });

        expect(onChange).toHaveBeenCalledWith(file);
    });

    it('lists the staged file by name', () => {
        render(<FileField id="image" label="Logo" value={png()} onChange={() => {}} />);

        expect(screen.getByText('logo.png')).toBeInTheDocument();
    });

    it('previews a newly picked image', () => {
        const { container, rerender } = render(<FileField id="image" label="Logo" value={null} onChange={() => {}} />);
        const file = png();
        fireEvent.change(fileInput(container), { target: { files: [file] } });
        rerender(<FileField id="image" label="Logo" value={file} onChange={() => {}} />);

        expect(container.querySelector('img')).toHaveAttribute('src', 'blob:preview');
    });

    it('shows the stored file when nothing new is staged', () => {
        const { container } = render(
            <FileField id="image" label="Logo" value={null} onChange={() => {}} currentUrl="/app/manufacturers/1/image" onRemoveCurrent={() => {}} />,
        );

        expect(container.querySelector('img')).toHaveAttribute('src', '/app/manufacturers/1/image');
    });

    it('previews a stored file that cannot be removed', () => {
        render(<FileField id="image" label="Logo" value={null} onChange={() => {}} currentUrl="/stored.png" />);

        expect(screen.getByRole('img', { name: 'Logo' })).toHaveAttribute('src', '/stored.png');
        expect(screen.queryByRole('button', { name: /remove/i })).not.toBeInTheDocument();
    });

    it('discards the staged file without touching the stored one', () => {
        const onChange = vi.fn();
        const onRemove = vi.fn();
        render(<FileField id="image" label="Logo" value={png()} onChange={onChange} currentUrl="/stored.png" onRemoveCurrent={onRemove} />);

        fireEvent.click(screen.getByRole('button', { name: /remove/i }));

        expect(onChange).toHaveBeenCalledWith(null);
        expect(onRemove).not.toHaveBeenCalled();
    });

    it('removes the stored file only when a handler is given', () => {
        const onRemove = vi.fn();
        const { rerender } = render(
            <FileField id="image" label="Logo" value={null} onChange={() => {}} currentUrl="/stored.png" onRemoveCurrent={onRemove} />,
        );
        fireEvent.click(screen.getByRole('button', { name: /remove/i }));
        expect(onRemove).toHaveBeenCalled();

        // no stored file -> nothing to remove
        rerender(<FileField id="image" label="Logo" value={null} onChange={() => {}} onRemoveCurrent={onRemove} />);
        expect(screen.queryByRole('button', { name: /remove/i })).not.toBeInTheDocument();

        // no handler -> removal is forbidden
        rerender(<FileField id="image" label="Logo" value={null} onChange={() => {}} currentUrl="/stored.png" />);
        expect(screen.queryByRole('button', { name: /remove/i })).not.toBeInTheDocument();
    });

    it('hides the stored file once it is marked for removal', () => {
        const { container } = render(
            <FileField id="image" label="Logo" value={null} onChange={() => {}} currentUrl="/stored.png"
                onRemoveCurrent={() => {}} currentRemoved />,
        );

        expect(container.querySelector('img')).toBeNull();
        expect(screen.queryByRole('button', { name: /remove/i })).not.toBeInTheDocument();
    });

    it('renders the hint and the validation error', () => {
        render(<FileField id="image" label="Logo" value={null} onChange={() => {}} hint="PNG, max 2 MB" error="Too large" />);

        expect(screen.getByText('PNG, max 2 MB')).toBeInTheDocument();
        expect(screen.getByText('Too large')).toBeInTheDocument();
        expect(screen.getByLabelText('Logo')).toHaveAttribute('aria-invalid', 'true');
    });
});
