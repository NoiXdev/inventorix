import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/assets/a1', props: {} as Record<string, unknown> }));
const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    Link: ({ children, href, className }: any) => <a href={href} className={className}>{children}</a>,
    router,
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ children, pageHeader }: any) => <div data-testid="layout" data-page-header={String(pageHeader)}>{children}</div>,
}));

import { DetailPage, SignalRow, StatusBand } from '../detail-page';

const tabs = [
    { value: 'overview', label: 'Overview', panel: <p>overview panel</p> },
    { value: 'licenses', label: 'Licenses', count: 2, panel: <p>licenses panel</p> },
    { value: 'files', label: 'Files', count: 0, panel: <p>files panel</p> },
];

const base = {
    title: 'Laptop',
    breadcrumbs: [],
    eyebrow: { label: 'Assets · INV-7', href: '/app/assets' },
    tabs,
    listLabel: 'Asset sections',
};

/** Sets the address the hook reads, as a landing on that URL would. */
function visit(search: string) {
    window.history.replaceState(null, '', `/app/assets/a1${search}`);
}

afterEach(() => {
    visit('');
    router.replace.mockClear();
});

describe('DetailPage', () => {
    it('opens the first tab without ?tab and the named one with it', () => {
        visit('');
        const { unmount } = render(<DetailPage {...base} />);
        expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByText('overview panel')).toBeInTheDocument();
        expect(screen.getByTestId('layout')).toHaveAttribute('data-page-header', 'false');
        unmount();

        visit('?tab=licenses');
        render(<DetailPage {...base} />);
        expect(screen.getByRole('tab', { name: /Licenses/ })).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByText('licenses panel')).toBeInTheDocument();
    });

    it('falls back to the first tab for an unknown ?tab', () => {
        visit('?tab=gone');
        render(<DetailPage {...base} />);
        expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByText('overview panel')).toBeInTheDocument();
    });

    it('switching a tab goes through router.replace and keeps other params', () => {
        const replaceState = vi.spyOn(window.history, 'replaceState');
        visit('?tab=licenses&x=1');
        replaceState.mockClear();
        render(<DetailPage {...base} />);

        const overview = screen.getByRole('tab', { name: 'Overview' });
        fireEvent.mouseDown(overview);
        fireEvent.click(overview);

        expect(router.replace).toHaveBeenCalledTimes(1);
        const options = router.replace.mock.calls[0][0];
        expect(options.url).toMatch(/\?x=1$/);
        expect(options.preserveState).toBe(true);
        expect(options.preserveScroll).toBe(true);
        expect(replaceState).not.toHaveBeenCalled();
        expect(overview).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByText('overview panel')).toBeInTheDocument();
        replaceState.mockRestore();
    });

    it('writes ?tab= for a tab other than the first', () => {
        visit('?x=1');
        render(<DetailPage {...base} />);
        const licenses = screen.getByRole('tab', { name: /Licenses/ });
        fireEvent.mouseDown(licenses);
        fireEvent.click(licenses);
        expect(router.replace.mock.calls[0][0].url).toBe('/app/assets/a1?x=1&tab=licenses');
    });

    it('hides a zero count on a tab', () => {
        render(<DetailPage {...base} />);
        expect(screen.getByTestId('tab-count-licenses')).toHaveTextContent('2');
        expect(screen.queryByTestId('tab-count-files')).toBeNull();
    });

    it('renders no signal row for no signals', () => {
        const { container } = render(<DetailPage {...base} signals={[]} />);
        expect(container.querySelector('[data-slot="signal-row"]')).toBeNull();
        const empty = render(<SignalRow signals={[]} />);
        expect(empty.container).toBeEmptyDOMElement();
    });

    it('renders the signals in one row', () => {
        render(
            <DetailPage
                {...base}
                signals={[
                    { key: 'audit', tone: 'danger', text: 'Audit overdue' },
                    { key: 'warranty', tone: 'warning', text: 'Warranty ends soon' },
                ]}
            />,
        );
        const row = document.querySelector('[data-slot="signal-row"]') as HTMLElement;
        expect(row).toHaveTextContent('Audit overdue');
        expect(row).toHaveTextContent('Warranty ends soon');
    });

    it('renders the activity bar as a second tab list', () => {
        render(
            <DetailPage
                {...base}
                activity={[
                    { value: 'history', label: 'History', count: 24, panel: <p>history panel</p> },
                    { value: 'maintenances', label: 'Maintenances', panel: <p>maintenances panel</p> },
                ]}
            />,
        );
        const lists = screen.getAllByRole('tablist');
        expect(lists).toHaveLength(2);
        expect(lists[0]).toHaveAccessibleName('Asset sections');
        expect(lists[1]).toHaveAccessibleName('Activity');
        expect(screen.getByText('history panel')).toBeInTheDocument();
    });
});

describe('StatusBand', () => {
    it('shows the Status label, the state and the actions', () => {
        render(<StatusBand actions={<button type="button">Check in</button>}>Checked out to Ada</StatusBand>);
        expect(screen.getByText('Status')).toBeInTheDocument();
        expect(screen.getByText('Checked out to Ada')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Check in' })).toBeInTheDocument();
    });
});

describe('DetailPage with one tab', () => {
    it('draws the panel without a tab bar', () => {
        visit('');
        render(<DetailPage {...base} tabs={[tabs[0]]} />);
        expect(screen.queryByRole('tablist', { name: 'Asset sections' })).not.toBeInTheDocument();
        expect(screen.getByText('overview panel')).toBeInTheDocument();
    });

    it('names the panel after the list label', () => {
        visit('');
        render(<DetailPage {...base} tabs={[tabs[0]]} />);
        expect(screen.getByRole('region', { name: 'Asset sections' })).toHaveTextContent('overview panel');
    });
});

describe('SignalRow tint', () => {
    const row = () => document.querySelector('[data-slot="signal-row"]') as HTMLElement;

    it('is destructive when any signal is danger', () => {
        render(<SignalRow signals={[{ key: 'audit', tone: 'danger', text: 'Overdue' }, { key: 'warranty', tone: 'warning', text: 'Ending' }]} />);
        expect(row().className).toContain('var(--destructive)');
        expect(row().className).not.toContain('var(--warning)');
    });

    it('is warning when all signals are warnings, also for a blocked one', () => {
        render(<SignalRow signals={[{ key: 'blocked', tone: 'warning', text: 'None left' }]} />);
        expect(row().className).toContain('var(--warning)');
        expect(screen.getByText('None left')).toBeInTheDocument();
    });
});
