import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

// Records what the dialog is drawn with, so the closing render can be checked.
const drawn = vi.hoisted(() => [] as Array<{ open?: boolean; title: string; tone?: string }>);
vi.mock('@noix-dev/brix-react', async () => {
    const actual = await vi.importActual<typeof import('@noix-dev/brix-react')>('@noix-dev/brix-react');
    return {
        ...actual,
        ConfirmDialog: (props: Parameters<typeof actual.ConfirmDialog>[0]) => {
            drawn.push({ open: props.open, title: props.title, tone: props.tone });
            return <actual.ConfirmDialog {...props} />;
        },
    };
});

import { ConfirmProvider, useConfirm } from '../use-confirm';

type Ask = ReturnType<typeof useConfirm>;
let ask: Ask;

function Probe() {
    ask = useConfirm();
    return null;
}

const mount = () => render(<><ConfirmProvider /><Probe /></>);

afterEach(() => { drawn.length = 0; });

describe('useConfirm', () => {
    it('resolves true after the confirm button and shows the title', async () => {
        mount();
        let answer!: Promise<boolean>;
        act(() => { answer = ask({ title: 'Delete asset?', confirmLabel: 'Delete', destructive: true }); });
        expect(await screen.findByRole('alertdialog', { name: 'Delete asset?' })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
        await expect(answer).resolves.toBe(true);
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });

    it('keeps the last title and tone while the dialog closes', async () => {
        mount();
        let answer!: Promise<boolean>;
        act(() => { answer = ask({ title: 'Delete asset?', confirmLabel: 'Delete', destructive: true }); });
        fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
        await answer;
        expect(drawn.at(-1)).toEqual({ open: false, title: 'Delete asset?', tone: 'danger' });
    });

    it('resolves false after cancel', async () => {
        mount();
        let answer!: Promise<boolean>;
        act(() => { answer = ask({ title: 'Delete asset?' }); });
        expect(await screen.findByRole('dialog', { name: 'Delete asset?' })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        await expect(answer).resolves.toBe(false);
    });

    it('resolves false when no provider is mounted', async () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        render(<Probe />);
        await expect(ask({ title: 'Delete asset?' })).resolves.toBe(false);
        expect(error).toHaveBeenCalledOnce();
        error.mockRestore();
    });

    it('answers an open question false when a second one is asked', async () => {
        mount();
        let first!: Promise<boolean>;
        act(() => { first = ask({ title: 'Delete asset?' }); });
        act(() => { void ask({ title: 'Delete user?' }); });
        await expect(first).resolves.toBe(false);
        expect(await screen.findByRole('dialog', { name: 'Delete user?' })).toBeInTheDocument();
    });

    it('answers an open question false when the provider unmounts (navigation)', async () => {
        const { unmount } = mount();
        let answer!: Promise<boolean>;
        act(() => { answer = ask({ title: 'Delete asset?' }); });
        unmount();
        await expect(answer).resolves.toBe(false);
    });
});
