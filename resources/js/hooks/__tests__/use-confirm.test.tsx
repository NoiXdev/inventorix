import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ConfirmProvider, useConfirm } from '../use-confirm';

type Ask = ReturnType<typeof useConfirm>;
let ask: Ask;

function Probe() {
    ask = useConfirm();
    return null;
}

const mount = () => render(<><ConfirmProvider /><Probe /></>);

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

    it('resolves false after cancel', async () => {
        mount();
        let answer!: Promise<boolean>;
        act(() => { answer = ask({ title: 'Delete asset?' }); });
        expect(await screen.findByRole('dialog', { name: 'Delete asset?' })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        await expect(answer).resolves.toBe(false);
    });
});
