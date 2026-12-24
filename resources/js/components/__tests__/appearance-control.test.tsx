import { fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useAppearance } from '@/hooks/use-appearance';
import { AppearanceControl } from '../appearance-control';

const reset = () => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    document.documentElement.removeAttribute('data-brix-table-density');
    document.documentElement.removeAttribute('data-brix-page-density');
};

beforeEach(reset);
afterEach(reset);

const open = () => fireEvent.click(screen.getByRole('button', { name: 'Appearance' }));

describe('AppearanceControl', () => {
    it('applies and stores Dark through use-appearance', () => {
        render(<AppearanceControl />);
        open();
        fireEvent.click(screen.getByRole('radio', { name: 'Dark' }));
        expect(localStorage.getItem('appearance')).toBe('dark');
        expect(document.documentElement.classList.contains('dark')).toBe(true);
        expect(screen.getByRole('radio', { name: 'Dark' })).toHaveAttribute('aria-checked', 'true');
    });

    it('shows the stored choice after a reload', () => {
        localStorage.setItem('appearance', 'light');
        const first = render(<AppearanceControl />);
        open();
        fireEvent.click(screen.getByRole('radio', { name: 'System' }));
        first.unmount();

        expect(renderHook(() => useAppearance()).result.current.appearance).toBe('system');
        render(<AppearanceControl />);
        open();
        expect(screen.getByRole('radio', { name: 'System' })).toHaveAttribute('aria-checked', 'true');
    });

    it('offers table and page density beside the colour mode', () => {
        render(<AppearanceControl />);
        open();
        expect(screen.getByRole('radio', { name: 'Dark' })).toBeInTheDocument();
        expect(screen.getByRole('radiogroup', { name: 'Table density' })).toBeInTheDocument();
        expect(screen.getByRole('radiogroup', { name: 'Page density' })).toBeInTheDocument();
    });

    it('choosing compact table density sets the root attribute', () => {
        render(<AppearanceControl />);
        open();
        fireEvent.click(screen.getAllByRole('radio', { name: 'Compact' })[0]);
        expect(document.documentElement).toHaveAttribute('data-brix-table-density', 'compact');
        expect(localStorage.getItem('inventorix.tableDensity')).toBe('compact');
    });

    it('choosing dense page density sets the page root attribute', () => {
        render(<AppearanceControl />);
        open();
        fireEvent.click(screen.getAllByRole('radio', { name: 'Dense' }).at(-1)!);
        expect(document.documentElement).toHaveAttribute('data-brix-page-density', 'dense');
        expect(localStorage.getItem('inventorix.pageDensity')).toBe('dense');
    });
});
