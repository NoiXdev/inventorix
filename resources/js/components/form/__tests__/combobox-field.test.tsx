import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ComboboxField } from '../combobox-field';

const options = [
    { value: 'a', label: 'Ada Lovelace' },
    { value: 'g', label: 'Grace Hopper' },
];

const open = () => fireEvent.click(screen.getByLabelText('Person'));
const search = (text: string) => fireEvent.change(screen.getByTestId('search-select-search'), { target: { value: text } });

describe('ComboboxField', () => {
    it('shows the selected option label on the trigger', () => {
        render(<ComboboxField id="p" label="Person" value="g" onChange={() => {}} options={options} />);
        expect(screen.getByLabelText('Person')).toHaveTextContent('Grace Hopper');
    });

    it('shows the placeholder while nothing is chosen', () => {
        render(<ComboboxField id="p" label="Person" value="" onChange={() => {}} options={options} placeholder="Pick one" />);
        expect(screen.getByLabelText('Person')).toHaveTextContent('Pick one');
    });

    it('filters options by the search query', () => {
        render(<ComboboxField id="p" label="Person" value="" onChange={() => {}} options={options} />);
        open();
        search('grace');
        expect(screen.getByText('Grace Hopper')).toBeInTheDocument();
        expect(screen.queryByText('Ada Lovelace')).not.toBeInTheDocument();
    });

    it('calls onChange with the option value and closes on select', () => {
        const onChange = vi.fn();
        render(<ComboboxField id="p" label="Person" value="" onChange={onChange} options={options} />);
        open();
        fireEvent.click(screen.getByText('Ada Lovelace'));
        expect(onChange).toHaveBeenCalledWith('a');
        expect(screen.queryByTestId('search-select-search')).not.toBeInTheDocument();
    });

    it('closes on Escape', () => {
        render(<ComboboxField id="p" label="Person" value="" onChange={() => {}} options={options} />);
        open();
        fireEvent.keyDown(screen.getByTestId('search-select-search'), { key: 'Escape' });
        expect(screen.queryByTestId('search-select-search')).not.toBeInTheDocument();
    });

    it('describes the field with its hint', () => {
        render(<ComboboxField id="p" label="Person" value="" onChange={() => {}} options={options} hint="Empty: nobody." />);
        expect(screen.getByLabelText('Person')).toHaveAccessibleDescription('Empty: nobody.');
    });

    it('lets the select shrink inside its column', () => {
        render(<ComboboxField id="p" label="Person" value="" onChange={() => {}} options={options} />);
        expect(screen.getByLabelText('Person').closest('.relative')).toHaveClass('min-w-0');
    });
});
