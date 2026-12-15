import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CustomFieldInput, type CustomFieldDefinition } from '../custom-field-input';

const field = (overrides: Partial<CustomFieldDefinition>): CustomFieldDefinition => ({
    db_column: 'cf_x', name: 'X', element: 'text', format: 'ANY', help_text: null, required: false, options: [], ...overrides,
});

describe('CustomFieldInput', () => {
    it('renders a text input with help text and a required marker', () => {
        const onChange = vi.fn();
        render(<CustomFieldInput field={field({ name: 'MAC', required: true, help_text: 'Colon-separated' })} value="" onChange={onChange} />);
        fireEvent.change(screen.getByLabelText(/MAC/), { target: { value: '00:11' } });
        expect(onChange).toHaveBeenCalledWith('00:11');
        expect(screen.getByText('Colon-separated')).toBeInTheDocument();
        expect(screen.getByText('*')).toBeInTheDocument();
    });

    it('shows the help text and error under a field', () => {
        render(<CustomFieldInput field={field({ name: 'Tag', element: 'select', options: ['A'], help_text: 'Pick one' })} value="" onChange={() => {}} error="Required" />);
        expect(screen.getByText('Pick one')).toBeInTheDocument();
        expect(screen.getByText('Required')).toBeInTheDocument();
    });

    it('toggles checkbox choices as an array', () => {
        const onChange = vi.fn();
        render(<CustomFieldInput field={field({ element: 'checkbox', options: ['USB', 'LAN'] })} value={['USB']} onChange={onChange} />);
        const boxes = screen.getAllByRole('checkbox');
        fireEvent.click(boxes[1]);
        expect(onChange).toHaveBeenCalledWith(['USB', 'LAN']);
        fireEvent.click(boxes[0]);
        expect(onChange).toHaveBeenCalledWith([]);
    });

    it('picks a radio option', () => {
        const onChange = vi.fn();
        render(<CustomFieldInput field={field({ element: 'radio', options: ['Yes', 'No'] })} value={null} onChange={onChange} />);
        fireEvent.click(screen.getByLabelText('No'));
        expect(onChange).toHaveBeenCalledWith('No');
    });

    it('converts datetimes between the server and the datetime-local input', () => {
        const onChange = vi.fn();
        render(<CustomFieldInput field={field({ name: 'At', element: 'datetime_picker' })} value="2027-03-01 09:30:00" onChange={onChange} />);
        const input = screen.getByLabelText('At') as HTMLInputElement;
        expect(input.value).toBe('01/03/2027 09:30');
        fireEvent.change(input, { target: { value: '02/03/2027 10:15' } });
        fireEvent.blur(input);
        expect(onChange).toHaveBeenCalledWith('2027-03-02 10:15:00');
    });

    it.each(['text', 'textarea', 'select', 'date_picker'])('%s puts the help text in the control description', (element) => {
        render(<CustomFieldInput field={field({ name: 'Fld', element, options: ['A'], help_text: 'Be precise' })} value="" onChange={() => {}} />);
        expect(screen.getByLabelText('Fld')).toHaveAccessibleDescription('Be precise');
    });

    it.each(['text', 'textarea', 'select', 'date_picker', 'datetime_picker', 'radio', 'checkbox'])(
        '%s shows the error and marks the control invalid', (element) => {
            render(<CustomFieldInput field={field({ name: 'Fld', element, options: ['A', 'B'] })} value={element === 'checkbox' ? [] : ''} onChange={() => {}} error="Not valid" />);
            expect(screen.getByText('Not valid')).toBeInTheDocument();
            const control = element === 'radio' ? screen.getByRole('radiogroup')
                : element === 'checkbox' ? screen.getByRole('group')
                    : screen.getByLabelText('Fld');
            expect(control).toHaveAttribute('aria-invalid', 'true');
        },
    );
});
