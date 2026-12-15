import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ComboboxField } from '../combobox-field';
import { DateField } from '../date-field';
import { FileField } from '../file-field';
import { MultiSelectField } from '../multi-select-field';
import { NumberField } from '../number-field';
import { PasswordField } from '../password-field';
import { SelectField } from '../select-field';
import { SwitchField } from '../switch-field';
import { TagsInput } from '../tags-input';
import { TextField } from '../text-field';
import { TextareaField } from '../textarea-field';

const opts = [{ value: 'a', label: 'Ada Lovelace' }, { value: 'g', label: 'Grace Hopper' }];
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 20)));

// Every wrapper: its label names the control, and an error shows under the field with
// aria-invalid on the control.
const cases: [string, (error?: string) => React.ReactElement][] = [
    ['TextField', (error) => <TextField id="f" label="Field" value="" onChange={() => {}} error={error} />],
    ['TextareaField', (error) => <TextareaField id="f" label="Field" value="" onChange={() => {}} error={error} />],
    ['NumberField', (error) => <NumberField id="f" label="Field" value="" onChange={() => {}} error={error} />],
    ['PasswordField', (error) => <PasswordField id="f" label="Field" value="" onChange={() => {}} error={error} />],
    ['DateField', (error) => <DateField id="f" label="Field" value="" onChange={() => {}} error={error} />],
    ['SelectField', (error) => <SelectField id="f" label="Field" value="" options={opts} onChange={() => {}} error={error} />],
    ['ComboboxField', (error) => <ComboboxField id="f" label="Field" value="" options={opts} onChange={() => {}} error={error} />],
    ['TagsInput', (error) => <TagsInput id="f" label="Field" value={[]} onChange={() => {}} error={error} />],
    ['FileField', (error) => <FileField id="f" label="Field" value={null} onChange={() => {}} error={error} />],
    ['SwitchField', (error) => <SwitchField id="f" label="Field" checked={false} onChange={() => {}} error={error} />],
];

describe('form field contract', () => {
    it.each(cases)('%s links its label to the control', (_name, make) => {
        render(make());
        expect(screen.getByLabelText('Field')).toBeInTheDocument();
    });

    it.each(cases)('%s shows the error and marks the control invalid', (_name, make) => {
        render(make('Something is wrong'));
        expect(screen.getByText('Something is wrong')).toBeInTheDocument();
        expect(screen.getByLabelText('Field')).toHaveAttribute('aria-invalid', 'true');
    });

    it('MultiSelectField links its label to the search input', () => {
        render(<MultiSelectField id="f" label="Field" options={opts} value={[]} onChange={() => {}} />);
        expect(screen.getByLabelText('Field')).toBeInTheDocument();
    });
});

describe('form field values', () => {
    it('TextField emits the typed string', () => {
        const onChange = vi.fn();
        render(<TextField id="f" label="Name" value="" onChange={onChange} />);
        fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ada' } });
        expect(onChange).toHaveBeenCalledWith('Ada');
    });

    it('NumberField keeps step and emits the raw string', () => {
        const onChange = vi.fn();
        render(<NumberField id="cost" label="Cost" value="" step="0.01" onChange={onChange} />);
        const input = screen.getByLabelText('Cost');
        expect(input).toHaveAttribute('step', '0.01');
        fireEvent.change(input, { target: { value: '149.90' } });
        expect(onChange).toHaveBeenCalledWith('149.90');
    });

    it('DateField shows DD/MM/YYYY and emits YYYY-MM-DD', () => {
        const onChange = vi.fn();
        const { rerender } = render(<DateField id="d" label="Date" value="" onChange={onChange} />);
        // The picker commits a typed date when the field is left.
        fireEvent.change(screen.getByLabelText('Date'), { target: { value: '05/03/2026' } });
        fireEvent.blur(screen.getByLabelText('Date'));
        expect(onChange).toHaveBeenCalledWith('2026-03-05');

        rerender(<DateField id="d" label="Date" value="2024-01-15" onChange={onChange} />);
        expect(screen.getByLabelText('Date')).toHaveValue('15/01/2024');
    });

    it('SelectField emits the option value and maps the clear row to an empty string', async () => {
        const onChange = vi.fn();
        render(<SelectField id="s" label="Person" nullable value="a" options={opts} onChange={onChange} />);
        const trigger = screen.getByLabelText('Person');
        expect(trigger).toHaveTextContent('Ada Lovelace');

        fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: 'mouse' });
        await settle();
        fireEvent.click(screen.getByRole('option', { name: 'Grace Hopper' }));
        await settle();
        expect(onChange).toHaveBeenCalledWith('g');

        fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: 'mouse' });
        await settle();
        fireEvent.click(screen.getByRole('option', { name: '—' }));
        await settle();
        expect(onChange).toHaveBeenLastCalledWith('');
    });

    it('ComboboxField searches and emits the picked option value', () => {
        const onChange = vi.fn();
        render(<ComboboxField id="p" label="Person" value="" onChange={onChange} options={opts} />);
        fireEvent.click(screen.getByLabelText('Person'));
        fireEvent.change(screen.getByTestId('search-select-search'), { target: { value: 'grace' } });
        expect(screen.queryByText('Ada Lovelace')).not.toBeInTheDocument();
        fireEvent.click(screen.getByText('Grace Hopper'));
        expect(onChange).toHaveBeenCalledWith('g');
    });

    it('ComboboxField clears a nullable value to an empty string', () => {
        const onChange = vi.fn();
        render(<ComboboxField id="p" label="Person" value="a" nullable onChange={onChange} options={opts} />);
        expect(screen.getByLabelText('Person')).toHaveTextContent('Ada Lovelace');
        fireEvent.click(screen.getByRole('button', { name: /clear/i }));
        expect(onChange).toHaveBeenCalledWith('');
    });

    it('ComboboxField offers no clear control unless nullable', () => {
        render(<ComboboxField id="p" label="Person" value="a" onChange={() => {}} options={opts} />);
        expect(screen.queryByRole('button', { name: /clear/i })).not.toBeInTheDocument();
    });

    it('MultiSelectField emits the chosen values', () => {
        const onChange = vi.fn();
        render(<MultiSelectField id="x" label="X" options={opts} value={['a']} onChange={onChange} />);
        fireEvent.focus(screen.getByLabelText('X'));
        fireEvent.click(screen.getByLabelText('X'));
        fireEvent.click(screen.getByRole('option', { name: /Grace Hopper/ }));
        expect(onChange).toHaveBeenCalledWith(['a', 'g']);
    });
});
