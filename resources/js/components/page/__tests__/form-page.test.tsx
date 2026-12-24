import { fireEvent, render, screen } from '@testing-library/react';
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

describe('FormSection', () => {
    it('renders its title as a heading with the description', () => {
        render(<FormSection title="Basics" description="Name and tag"><input aria-label="Name" /></FormSection>);
        expect(screen.getByRole('heading', { name: 'Basics' })).toBeInTheDocument();
        expect(screen.getByText('Name and tag')).toBeInTheDocument();
    });
});
