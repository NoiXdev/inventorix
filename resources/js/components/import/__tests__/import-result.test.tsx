import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ImportResult } from '../import-result';

describe('ImportResult', () => {
    it('shows a success callout with the count when nothing failed', () => {
        render(<ImportResult result={{ imported: 3, failed: [], warnings: [] }} />);
        expect(screen.getByText('Imported 3.')).toBeInTheDocument();
        expect(screen.queryByRole('list')).not.toBeInTheDocument();
    });

    it('lists failed rows and warnings', () => {
        render(<ImportResult result={{
            imported: 1,
            failed: [{ row: 3, message: 'Unknown status [nonsense].' }],
            warnings: [{ row: 7, message: 'Manager max@example.com not found, left empty.' }],
        }} />);
        expect(screen.getByText('Imported 1, 1 failed, 1 warning.')).toBeInTheDocument();
        expect(screen.getByText('Row 3: Unknown status [nonsense].')).toBeInTheDocument();
        expect(screen.getByText('Row 7: Manager max@example.com not found, left empty.')).toBeInTheDocument();
    });
});
