import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/licenses/5', props: {} as Record<string, unknown> }));
vi.mock('@inertiajs/react', () => ({ usePage: () => page }));

import { useNavEntry, useRecordEyebrow } from '../use-nav-entry';

describe('useNavEntry', () => {
    it('finds the entry of the current url, ignoring the query', () => {
        page.url = '/app/licenses/5?tab=seats';
        const { result } = renderHook(() => useNavEntry());
        expect(result.current?.item.href).toBe('/app/licenses');
    });

    it('is null outside the nav', () => {
        page.url = '/nowhere';
        const { result } = renderHook(() => useNavEntry());
        expect(result.current).toBeNull();
    });
});

describe('useRecordEyebrow', () => {
    it('joins the nav label and the identifier', () => {
        page.url = '/app/licenses/5';
        const { result } = renderHook(() => useRecordEyebrow('INV-1'));
        expect(result.current).toEqual({ label: 'Licenses · INV-1', href: '/app/licenses' });
    });

    it('is the bare label without an identifier', () => {
        page.url = '/app/licenses/5';
        expect(renderHook(() => useRecordEyebrow(null)).result.current.label).toBe('Licenses');
        expect(renderHook(() => useRecordEyebrow('  ')).result.current.label).toBe('Licenses');
    });

    it('takes an explicit href', () => {
        page.url = '/app/licenses/5';
        expect(renderHook(() => useRecordEyebrow('INV-1', '/app/x')).result.current.href).toBe('/app/x');
    });
});
