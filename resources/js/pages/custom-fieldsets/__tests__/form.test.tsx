import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const submit = vi.fn();
vi.mock('@inertiajs/react', () => ({
    useForm: (initial: Record<string, any>) => {
        const state = { data: { ...initial } } as any;
        return {
            get data() { return state.data; },
            setData: (k: string, v: unknown) => { state.data = { ...state.data, [k]: v }; },
            submit, processing: false, errors: {},
        };
    },
}));

import { CustomFieldsetForm } from '../custom-fieldset-form';

const available = [
    { id: 'f1', name: 'Serial', element_label: 'Text', auto_add_to_fieldsets: false },
    { id: 'f2', name: 'Warranty', element_label: 'Date', auto_add_to_fieldsets: false },
];

describe('CustomFieldsetForm', () => {
    it('lists the fields in order with their type, a required switch and ordering controls', () => {
        render(<CustomFieldsetForm initial={{ id: 's', name: 'Laptops', fields: [{ id: 'f1', required: true }, { id: 'f2', required: false }] }}
            availableFields={available} submitUrl="/app/custom-fieldsets/s" method="put" />);
        const items = screen.getAllByRole('listitem');
        expect(items).toHaveLength(2);
        expect(items[0]).toHaveTextContent('Serial');
        expect(items[0]).toHaveTextContent('Text');
        expect(screen.getByRole('switch', { name: 'Serial required' })).toBeChecked();
        expect(screen.getByRole('switch', { name: 'Warranty required' })).not.toBeChecked();
        expect(screen.getAllByRole('button', { name: 'Move up' })[0]).toBeDisabled();
        expect(screen.getAllByRole('button', { name: 'Move down' })[1]).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Remove Serial' })).toBeInTheDocument();
    });

    it('submits through the form', () => {
        render(<CustomFieldsetForm availableFields={available} submitUrl="/app/custom-fieldsets" method="post" />);
        fireEvent.submit(screen.getByRole('button', { name: 'Save' }).closest('form')!);
        expect(submit).toHaveBeenCalledWith('post', '/app/custom-fieldsets');
    });
});
