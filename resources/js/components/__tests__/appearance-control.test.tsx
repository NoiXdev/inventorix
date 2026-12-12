import { fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useAppearance } from '@/hooks/use-appearance';
import { AppearanceControl } from '../appearance-control';

const reset = () => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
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
});
