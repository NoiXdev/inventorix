import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AssetImportDialog } from '../asset-import-dialog';

describe('AssetImportDialog', () => {
    it('opens the dialog with a file input', () => {
        render(<AssetImportDialog />);
        fireEvent.click(screen.getByRole('button', { name: /import/i }));
        expect(screen.getByRole('dialog', { name: 'Import assets' })).toBeInTheDocument();
        expect(screen.getByText(/CSV with columns/)).toBeInTheDocument();
        expect(screen.getByLabelText('File')).toBeInTheDocument();
        expect(screen.getByRole('dialog').querySelector('input[type="file"]')).toHaveAttribute('accept', '.csv,.txt');
    });
});
