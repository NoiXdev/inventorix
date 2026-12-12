import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MultiSelectField } from '../multi-select-field';

const opts = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Bravo' }];

const openList = () => {
    fireEvent.focus(screen.getByLabelText('X'));
    fireEvent.click(screen.getByLabelText('X'));
};

describe('MultiSelectField', () => {
    it('adds a value', () => {
        const onChange = vi.fn();
        render(<MultiSelectField id="x" label="X" options={opts} value={[]} onChange={onChange} />);
        openList();
        fireEvent.click(screen.getByRole('option', { name: /Alpha/ }));
        expect(onChange).toHaveBeenCalledWith(['a']);
    });

    it('removes a value through its chip', () => {
        const onChange = vi.fn();
        render(<MultiSelectField id="x" label="X" options={opts} value={['a', 'b']} onChange={onChange} />);
        fireEvent.click(screen.getByRole('button', { name: /Alpha/ }));
        expect(onChange).toHaveBeenCalledWith(['b']);
    });

    it('filters by search', () => {
        render(<MultiSelectField id="x" label="X" options={opts} value={[]} onChange={vi.fn()} />);
        openList();
        fireEvent.change(screen.getByRole('combobox'), { target: { value: 'brav' } });
        expect(screen.queryByRole('option', { name: /Alpha/ })).not.toBeInTheDocument();
        expect(screen.getByRole('option', { name: /Bravo/ })).toBeInTheDocument();
    });
});
