import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({ url: '/app/locations', props: { auth: { user: null, can: {} } } as Record<string, unknown> }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => page,
    useForm: () => ({ data: { file: null }, setData: vi.fn(), post: vi.fn(), reset: vi.fn(), processing: false, errors: {} }),
    Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
    router: { reload: vi.fn(), get: vi.fn(), visit: vi.fn(), delete: vi.fn() },
}));
vi.mock('@/layouts/app-layout', () => ({ default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));

import LocationsIndex from '../index';

const meta = { current_page: 1, last_page: 1, per_page: 25, total: 3 } as never;
const row = (id: string, name: string, depth: number) => ({
    id, name, depth, image_url: null, parent_path: null, city: null, country: null, country_name: null, manager_name: null, assets_count: 0,
});

describe('Locations index', () => {
    it('indents each nesting level by 16px', () => {
        render(<LocationsIndex locations={{ data: [row('a', 'HQ', 0), row('b', 'Floor 1', 1), row('c', 'Room 101', 2)], meta }} countryOptions={[]} parentOptions={[]} />);
        const cell = (name: string) => screen.getByText(name).closest('[data-depth]') as HTMLElement;
        expect(cell('HQ').style.paddingLeft).toBe('');
        expect(cell('Floor 1').style.paddingLeft).toBe('16px');
        expect(cell('Room 101').style.paddingLeft).toBe('32px');
    });
});
