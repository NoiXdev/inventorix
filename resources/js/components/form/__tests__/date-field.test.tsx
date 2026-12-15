import { render, screen, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import en from '@/lang/en.json';
import de from '@/lang/de.json';
import { useDictionary } from '@/lib/i18n';
import { DateField } from '../date-field';

describe('DateField', () => {
    afterEach(() => useDictionary('en', en));

    it('shows and takes DD.MM.YYYY in German', () => {
        useDictionary('de', de);
        const onChange = vi.fn();
        render(<DateField id="buy_date" label="Kaufdatum" value="2024-01-15" onChange={onChange} />);
        const input = screen.getByLabelText('Kaufdatum');
        expect(input).toHaveValue('15.01.2024');
        fireEvent.change(input, { target: { value: '05.03.2026' } });
        fireEvent.blur(input);
        expect(onChange).toHaveBeenCalledWith('2026-03-05');
    });

    it('shows a stored YYYY-MM-DD value as DD/MM/YYYY', () => {
        render(<DateField id="buy_date" label="Buy date" value="2024-01-15" onChange={() => {}} />);
        expect(screen.getByLabelText('Buy date')).toHaveValue('15/01/2024');
    });

    it('emits YYYY-MM-DD for a typed date', () => {
        const onChange = vi.fn();
        render(<DateField id="buy_date" label="Buy date" value="" onChange={onChange} />);
        const input = screen.getByLabelText('Buy date');
        fireEvent.change(input, { target: { value: '05/03/2026' } });
        fireEvent.blur(input);
        expect(onChange).toHaveBeenCalledWith('2026-03-05');
    });

    it('emits an empty string when the field is cleared', () => {
        const onChange = vi.fn();
        render(<DateField id="buy_date" label="Buy date" value="2024-01-15" onChange={onChange} />);
        const input = screen.getByLabelText('Buy date');
        fireEvent.change(input, { target: { value: '' } });
        fireEvent.blur(input);
        expect(onChange).toHaveBeenCalledWith('');
    });

    it('shows the error', () => {
        render(<DateField id="buy_date" label="Buy date" value="" onChange={() => {}} error="bad date" />);
        expect(screen.getByText('bad date')).toBeInTheDocument();
    });
});
