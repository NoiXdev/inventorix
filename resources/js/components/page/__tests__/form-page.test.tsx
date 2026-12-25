import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/assets/a1/edit', props: {} as Record<string, unknown> }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    Link: ({ children, href, className }: any) => <a href={href} className={className}>{children}</a>,
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ children, pageHeader }: any) => <div data-testid="layout" data-page-header={String(pageHeader)}>{children}</div>,
}));

import { FormPage, FormSection, saveBarState } from '../form-page';

const base = {
    title: 'Edit asset',
    breadcrumbs: [],
    eyebrow: { label: 'Assets', href: '/app/assets' },
    state: 'clean' as const,
    cancelHref: '/app/assets/a1',
    onDiscard: () => {},
    onSubmit: (e: { preventDefault: () => void }) => e.preventDefault(),
};

describe('saveBarState', () => {
    it('maps the four cases and lets processing win over errors', () => {
        expect(saveBarState({ processing: true, isDirty: true, hasErrors: true })).toBe('saving');
        expect(saveBarState({ processing: false, isDirty: true, hasErrors: true })).toBe('error');
        expect(saveBarState({ processing: false, isDirty: true, hasErrors: false })).toBe('dirty');
        expect(saveBarState({ processing: false, isDirty: false, hasErrors: false })).toBe('clean');
    });
});

describe('FormPage', () => {
    it('renders one Save and no save-and-close', () => {
        render(<FormPage {...base}><FormSection title="Basics"><input aria-label="Name" /></FormSection></FormPage>);
        const submits = screen
            .getAllByRole('button')
            .filter((button) => button.getAttribute('type') === 'submit');
        expect(submits).toHaveLength(1);
        expect(submits[0]).toHaveAccessibleName('Save');
        expect(screen.queryByRole('button', { name: /save and close/i })).toBeNull();
        expect(screen.getByTestId('layout')).toHaveAttribute('data-page-header', 'false');
    });

    it('submits the form once', () => {
        const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
        render(<FormPage {...base} onSubmit={onSubmit}><FormSection title="Basics"><input aria-label="Name" /></FormSection></FormPage>);
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('does not submit while saving, even on Enter in a field', () => {
        const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
        render(<FormPage {...base} state="saving" onSubmit={onSubmit}><FormSection title="Basics"><input aria-label="Name" /></FormSection></FormPage>);
        fireEvent.submit(screen.getByLabelText('Name').closest('form')!);
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('Cancel links to cancelHref', () => {
        render(<FormPage {...base}><FormSection title="Basics">x</FormSection></FormPage>);
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/assets/a1');
    });

    it('Discard calls onDiscard while dirty', () => {
        const onDiscard = vi.fn();
        render(<FormPage {...base} state="dirty" onDiscard={onDiscard}><FormSection title="Basics">x</FormSection></FormPage>);
        fireEvent.click(screen.getByRole('button', { name: 'Discard' }));
        expect(onDiscard).toHaveBeenCalledTimes(1);
    });
});

describe('FormPage task bar', () => {
    const withAction = (props: Record<string, unknown> = {}) => (
        <FormPage {...base} action={{ label: 'Check out' }} {...props}>
            <FormSection title="Basics"><input aria-label="Name" /></FormSection>
        </FormPage>
    );

    it('draws the task button with its label in place of the save bar', () => {
        render(withAction());
        const submits = screen.getAllByRole('button').filter((b) => b.getAttribute('type') === 'submit');
        expect(submits).toHaveLength(1);
        expect(submits[0]).toHaveAccessibleName('Check out');
        expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Discard' })).toBeNull();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/assets/a1');
    });

    it('puts Cancel at the start, the error beside it and the task button at the end, like the save bar', () => {
        render(withAction({ state: 'error', error: 'Nothing selected' }));
        const cancel = screen.getByRole('link', { name: 'Cancel' });
        const error = screen.getByText('Nothing selected');
        const submit = screen.getByRole('button', { name: 'Check out' });
        expect(cancel.compareDocumentPosition(error) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(error.compareDocumentPosition(submit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(submit.parentElement).toHaveClass('ms-auto');
    });

    it('submits through the task button', () => {
        const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
        render(withAction({ onSubmit }));
        fireEvent.click(screen.getByRole('button', { name: 'Check out' }));
        expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('does not submit while the action is disabled', () => {
        const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
        render(withAction({ onSubmit, action: { label: 'Check out', disabled: true } }));
        const button = screen.getByRole('button', { name: 'Check out' });
        expect(button).toBeDisabled();
        fireEvent.click(button);
        fireEvent.submit(screen.getByLabelText('Name').closest('form')!);
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('does not submit while saving', () => {
        const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
        render(withAction({ onSubmit, state: 'saving' }));
        fireEvent.submit(screen.getByLabelText('Name').closest('form')!);
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('shows the error text on error', () => {
        render(withAction({ state: 'error', error: 'Nothing selected' }));
        expect(screen.getByText('Nothing selected')).toBeInTheDocument();
    });

    it('hides the error text outside the error state', () => {
        render(withAction({ error: 'Nothing selected' }));
        expect(screen.queryByText('Nothing selected')).toBeNull();
    });
});

describe('FormSection', () => {
    it('renders its title as a heading with the description', () => {
        render(<FormSection title="Basics" description="Name and tag"><input aria-label="Name" /></FormSection>);
        expect(screen.getByRole('heading', { name: 'Basics' })).toBeInTheDocument();
        expect(screen.getByText('Name and tag')).toBeInTheDocument();
    });
});

describe('FormPage additions', () => {
    it('draws head actions', () => {
        render(<FormPage {...base} actions={<button type="button">Extra</button>}><FormSection title="Basics">x</FormSection></FormPage>);
        const head = screen.getByRole('heading', { level: 1 }).closest('[data-slot="page-head-root"]');
        expect(head).not.toBeNull();
        expect(within(head as HTMLElement).getByRole('button', { name: 'Extra' })).toBeInTheDocument();
    });

    it("draws the task bar's before slot ahead of the submit", () => {
        const { container } = render(
            <FormPage {...base} action={{ label: 'Next', before: <button type="button">Back</button> }}>
                <FormSection title="Basics">x</FormSection>
            </FormPage>,
        );
        const bar = container.querySelector('[data-slot="task-bar"]') as HTMLElement;
        const back = within(bar).getByRole('button', { name: 'Back' });
        const next = within(bar).getByRole('button', { name: 'Next' });
        expect(back.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('aligns the fields to the top of their row', () => {
        const { container } = render(<FormPage {...base}><FormSection title="Basics"><input aria-label="Name" /></FormSection></FormPage>);
        const grid = container.querySelector('[data-slot="form-section"] > div:last-child') as HTMLElement;
        expect(grid).toHaveClass('items-start');
    });
});
