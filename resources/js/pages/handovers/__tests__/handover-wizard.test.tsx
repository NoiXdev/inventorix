import { useState } from 'react';
import { act, render, screen, fireEvent, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const post = vi.hoisted(() => vi.fn());
vi.mock('@inertiajs/react', () => ({
    useForm: <T extends Record<string, unknown>>(initial: T) => {
        const [data, setAll] = useState(initial);
        return {
            data,
            setData: (k: string | ((d: T) => T), v?: unknown) => setAll((d) => (typeof k === 'function' ? k(d) : { ...d, [k]: v })),
            post: (url: string, options: unknown) => post(url, options),
            processing: false,
            isDirty: false,
            errors: {},
        };
    },
    Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
    usePage: () => ({ url: '/app/handovers/create', props: {} }),
}));
// Like the real layout, the stand-in draws its own heading only while the page keeps the layout's header.
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, pageHeader = true, children }: { title: string; pageHeader?: boolean; children: React.ReactNode }) => (
        <div>{pageHeader && <h1>{title}</h1>}{children}</div>
    ),
}));
// The canvas has no drawing surface in happy-dom; a button stands in for a signed pad.
vi.mock('@/components/handover/signature-pad', () => ({
    SignaturePad: ({ onChange }: { onChange: (b64: string) => void }) => <button type="button" onClick={() => onChange('data:image/png;base64,AAAA')}>Sign</button>,
}));

import { HandoverWizard } from '../handover-wizard';

const props = {
    typeOptions: [
        { value: 'issue', label: 'Issue', allowedStatusIds: ['s-new', 's-storage'], assignsOwner: true },
        { value: 'return', label: 'Return', allowedStatusIds: ['s-in-use', 's-lend'], assignsOwner: false },
    ],
    recipientKindOptions: [{ value: 'internal', label: 'Internal' }, { value: 'external', label: 'External' }],
    userOptions: [{ value: 'u1', label: 'Ada', email: 'ada@x.test' }],
    assetOptions: [
        { value: 'a1', label: '(Acme) X1 — SN1', status_id: 's-new' },
        { value: 'a2', label: '(Dell) U27 — SN2', status_id: 's-in-use' },
    ],
    defaultTerms: 'Default terms',
    title: 'New handover',
    breadcrumbs: [{ label: 'Handovers', href: '/app/handovers' }, { label: 'New' }],
    eyebrow: { label: 'Handovers', href: '/app/handovers' },
    cancelHref: '/app/handovers',
};

/** A wizard whose only recipient kind is external, so step 2 needs just a name. */
const externalProps = { ...props, recipientKindOptions: [{ value: 'external', label: 'External' }] };

const pickAsset = () => fireEvent.click(screen.getByLabelText('(Acme) X1 — SN1', { selector: 'button' }));
const next = () => fireEvent.click(screen.getByRole('button', { name: /next/i }));
const form = () => document.querySelector('form') as HTMLFormElement;
const stepOf = (n: number) => within(screen.getByRole('list', { name: 'Handover steps' })).getAllByRole('listitem')[n - 1];

/** Walks an external wizard to step 4 with a named recipient. */
const toReview = () => {
    render(<HandoverWizard {...externalProps} />);
    pickAsset();
    next();
    fireEvent.change(screen.getByLabelText(/^Recipient name/), { target: { value: 'Ada' } });
    next();
    next();
};

describe('HandoverWizard', () => {
    beforeEach(() => post.mockClear());

    it('starts on step 1 and filters assets by the selected type allowed states', () => {
        render(<HandoverWizard {...props} />);
        // issue is the first type option (default); only the 'new' asset is eligible
        expect(screen.getByText('(Acme) X1 — SN1')).toBeInTheDocument();
        expect(screen.queryByText('(Dell) U27 — SN2')).not.toBeInTheDocument();
    });

    it('advances to the recipient step via Next', () => {
        render(<HandoverWizard {...props} />);
        // pick the eligible asset so step 1 is valid
        // (the Checkbox renders a hidden bubble <input> alongside the
        // visible checkbox button for native form association, so the query
        // is scoped to the button to avoid ambiguous matches)
        pickAsset();
        next();
        // "Recipient kind" is unique to step 2 (the progress bar's "Recipient"
        // label is always present, so match the field label instead).
        expect(screen.getByText('Recipient kind')).toBeInTheDocument();
        // recipient_kind defaults to the first option ('internal'), so the
        // recipient_user_id field (labelled "User") must render alongside it —
        // this is the field that was renamed mid-refactor.
        expect(screen.getByLabelText(/^User/)).toBeInTheDocument();
        expect(stepOf(2)).toHaveAttribute('aria-current', 'step');
    });

    it('shows the new-handover title once, with the stepper inside the card', () => {
        render(<HandoverWizard {...props} />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('heading', { level: 1, name: 'New handover' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/app/handovers');
        expect(form()).toContainElement(screen.getByRole('list', { name: 'Handover steps' }));
    });

    it('never posts before the review step', () => {
        render(<HandoverWizard {...externalProps} />);
        pickAsset();
        next();
        fireEvent.change(screen.getByLabelText(/^Recipient name/), { target: { value: 'Ada' } });
        fireEvent.submit(form());
        expect(post).not.toHaveBeenCalled();
        expect(stepOf(3)).toHaveAttribute('aria-current', 'step');
        fireEvent.submit(form());
        expect(post).not.toHaveBeenCalled();
        expect(stepOf(4)).toHaveAttribute('aria-current', 'step');
    });

    it('does not advance on a submit event while the step is incomplete', () => {
        render(<HandoverWizard {...props} />);
        fireEvent.submit(form());
        expect(post).not.toHaveBeenCalled();
        expect(stepOf(1)).toHaveAttribute('aria-current', 'step');
    });

    it('keeps Next disabled until the step is complete', () => {
        render(<HandoverWizard {...externalProps} />);
        expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
        pickAsset();
        expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
        next();
        expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
        fireEvent.change(screen.getByLabelText(/^Recipient name/), { target: { value: 'Ada' } });
        expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
    });

    it('keeps Create disabled without a signature', () => {
        toReview();
        const create = screen.getByRole('button', { name: 'Create handover' });
        expect(create).toBeDisabled();
        fireEvent.submit(form());
        expect(post).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole('button', { name: 'Sign' }));
        expect(screen.getByRole('button', { name: 'Create handover' })).toBeEnabled();
        fireEvent.submit(form());
        expect(post).toHaveBeenCalledTimes(1);
        expect(post.mock.calls[0][0]).toBe('/app/handovers');
    });

    it('goes back with Back, which sits before the submit', () => {
        render(<HandoverWizard {...externalProps} />);
        const back = screen.getByRole('button', { name: 'Back' });
        expect(back).toBeDisabled();
        expect(back.compareDocumentPosition(screen.getByRole('button', { name: 'Next' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(back).toHaveAttribute('type', 'button');
        pickAsset();
        next();
        expect(stepOf(2)).toHaveAttribute('aria-current', 'step');
        fireEvent.click(screen.getByRole('button', { name: 'Back' }));
        expect(stepOf(1)).toHaveAttribute('aria-current', 'step');
    });

    it('jumps to the step of the first bad field', () => {
        toReview();
        fireEvent.click(screen.getByRole('button', { name: 'Sign' }));
        fireEvent.submit(form());
        const { onError } = post.mock.calls[0][1] as { onError: (errors: Record<string, string>) => void };
        act(() => onError({ recipient_name: 'x' }));
        expect(stepOf(2)).toHaveAttribute('aria-current', 'step');
        expect(screen.getByText('Recipient kind')).toBeInTheDocument();
    });
});
