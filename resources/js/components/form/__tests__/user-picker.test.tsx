import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';

const post = vi.fn();
vi.mock('axios', () => ({
    default: {
        post: (...a: unknown[]) => post(...a),
        isAxiosError: (e: unknown): boolean => !!e && typeof e === 'object' && 'response' in e,
    },
}));

import { UserPicker } from '../user-picker';

const options = [{ value: 'a', label: 'Ada Lovelace' }];

function openPanel() {
    fireEvent.click(screen.getByLabelText('Person'));
}

function typeQuery(text: string) {
    fireEvent.change(screen.getByTestId('search-select-search'), { target: { value: text } });
}

const createRow = () => screen.queryByTestId('search-select-create');

describe('UserPicker', () => {
    beforeEach(() => { post.mockReset(); });

    it('searches and emits the picked user id', () => {
        const onChange = vi.fn();
        render(<UserPicker id="person_id" label="Person" value="" onChange={onChange}
            options={[...options, { value: 'g', label: 'Grace Hopper' }]} createUrl="/app/users/quick" />);
        openPanel();
        typeQuery('grace');
        expect(screen.queryByText('Ada Lovelace')).not.toBeInTheDocument();
        fireEvent.click(screen.getByText('Grace Hopper'));
        expect(onChange).toHaveBeenCalledWith('g');
    });

    it('shows the create action only when the query has no exact match', () => {
        render(<UserPicker id="person_id" label="Person" value="" onChange={() => {}} options={options} createUrl="/app/users/quick" />);
        openPanel();
        typeQuery('Ada Lovelace');
        expect(createRow()).not.toBeInTheDocument();
        typeQuery('Max Muster');
        expect(createRow()).toBeInTheDocument();
    });

    it('opens the dialog with the name prefilled from the query', () => {
        render(<UserPicker id="person_id" label="Person" value="" onChange={() => {}} options={options} createUrl="/app/users/quick" />);
        openPanel();
        typeQuery('Max Muster');
        fireEvent.click(createRow()!);
        expect(screen.getByLabelText(/first name/i)).toHaveValue('Max');
        expect(screen.getByLabelText(/last name/i)).toHaveValue('Muster');
    });

    it('posts the new person and selects the returned id', async () => {
        post.mockResolvedValue({ data: { id: 'new-1', name: 'Max Muster' } });
        const onChange = vi.fn();
        render(<UserPicker id="person_id" label="Person" value="" onChange={onChange} options={options} createUrl="/app/users/quick" />);
        openPanel();
        typeQuery('Max Muster');
        fireEvent.click(createRow()!);
        fireEvent.click(screen.getByRole('button', { name: /^create$/i }));

        await waitFor(() => expect(onChange).toHaveBeenCalledWith('new-1'));
        expect(post).toHaveBeenCalledWith('/app/users/quick',
            { firstname: 'Max', lastname: 'Muster', email: '' },
            expect.objectContaining({ headers: { Accept: 'application/json' } }));
    });

    it('maps 422 validation errors onto the dialog fields', async () => {
        post.mockRejectedValue({ response: { status: 422, data: { errors: { lastname: ['Last name missing.'] } } } });
        render(<UserPicker id="person_id" label="Person" value="" onChange={() => {}} options={options} createUrl="/app/users/quick" />);
        openPanel();
        typeQuery('Max');
        fireEvent.click(createRow()!);
        fireEvent.click(screen.getByRole('button', { name: /^create$/i }));
        await waitFor(() => expect(screen.getByText('Last name missing.')).toBeInTheDocument());
    });

    it('shows a generic error message on a non-422 failure and does not select anything', async () => {
        post.mockRejectedValue({ response: { status: 500 } });
        const onChange = vi.fn();
        render(<UserPicker id="person_id" label="Person" value="" onChange={onChange} options={options} createUrl="/app/users/quick" />);
        openPanel();
        typeQuery('Max Muster');
        fireEvent.click(createRow()!);
        fireEvent.click(screen.getByRole('button', { name: /^create$/i }));

        await waitFor(() =>
            expect(screen.getByText('The user could not be created. Please try again.')).toBeInTheDocument(),
        );
        expect(onChange).not.toHaveBeenCalled();
    });

    it('clears the stale generic error banner when the create dialog is reopened', async () => {
        post.mockRejectedValue({ response: { status: 500 } });
        render(<UserPicker id="person_id" label="Person" value="" onChange={() => {}} options={options} createUrl="/app/users/quick" />);
        openPanel();
        typeQuery('Max Muster');
        fireEvent.click(createRow()!);
        fireEvent.click(screen.getByRole('button', { name: /^create$/i }));

        await waitFor(() =>
            expect(screen.getByText('The user could not be created. Please try again.')).toBeInTheDocument(),
        );

        fireEvent.click(screen.getByRole('button', { name: /cancel/i }));

        openPanel();
        typeQuery('Max Muster');
        fireEvent.click(createRow()!);

        expect(screen.queryByText('The user could not be created. Please try again.')).not.toBeInTheDocument();
    });

    it('opens an empty create dialog via the trailing "+" action without opening the panel', () => {
        render(<UserPicker id="person_id" label="Person" value="" onChange={() => {}} options={options} createUrl="/app/users/quick" />);
        // The "+" action is always visible next to the field, independent of the dropdown.
        fireEvent.click(screen.getByRole('button', { name: 'Create new user' }));
        expect(screen.queryByTestId('search-select-search')).not.toBeInTheDocument();
        expect(screen.getByLabelText(/first name/i)).toHaveValue('');
        expect(screen.getByLabelText(/last name/i)).toHaveValue('');
        expect(screen.getByLabelText(/email/i)).toHaveValue('');
    });

    it('submits the create dialog with Enter and does not submit an outer page form', async () => {
        post.mockResolvedValue({ data: { id: 'new-1', name: 'Max Muster' } });
        const onChange = vi.fn();
        const outerSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
        render(
            <form onSubmit={outerSubmit}>
                <UserPicker id="person_id" label="Person" value="" onChange={onChange} options={options} createUrl="/app/users/quick" />
            </form>,
        );
        fireEvent.click(screen.getByRole('button', { name: 'Create new user' }));
        fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: 'Max' } });
        fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: 'Muster' } });
        const dialogForm = screen.getByLabelText(/first name/i).closest('form')!;
        expect(dialogForm).not.toBe(screen.getByLabelText('Person').closest('form'));
        expect(within(dialogForm).getByRole('button', { name: /^create$/i })).toHaveAttribute('type', 'submit');
        fireEvent.submit(dialogForm);
        await waitFor(() => expect(onChange).toHaveBeenCalledWith('new-1'));
        expect(post).toHaveBeenCalledTimes(1);
        expect(outerSubmit).not.toHaveBeenCalled();
    });
});
