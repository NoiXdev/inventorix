import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../asset-form', () => ({
    AssetForm: ({ breadcrumbs }: { breadcrumbs: { label: string }[] }) => (
        <ol>{breadcrumbs.map((crumb, i) => <li key={i} data-testid="crumb">{crumb.label}</li>)}</ol>
    ),
}));

import EditAsset from '../edit';

type Props = React.ComponentProps<typeof EditAsset>;
const asset = (patch: Record<string, unknown>) => ({ id: 'a1', name: null, asset_tag: null, serial: null, ...patch }) as never;

describe('EditAsset breadcrumb', () => {
    it('skips a blank name and falls back to the tag', () => {
        render(<EditAsset {...({ asset: asset({ name: '  ', asset_tag: 'INV-7' }) } as unknown as Props)} />);
        expect(screen.getAllByTestId('crumb').map((c) => c.textContent)).toEqual(['Assets', 'INV-7']);
    });

    it('falls back to the generic label when nothing is filled', () => {
        render(<EditAsset {...({ asset: asset({ name: '', asset_tag: '', serial: ' ' }) } as unknown as Props)} />);
        expect(screen.getAllByTestId('crumb')[1]).toHaveTextContent('Asset');
    });
});
