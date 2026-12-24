import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const layout = vi.hoisted(() => ({ breadcrumbs: undefined as { label: string }[] | undefined }));
vi.mock('@inertiajs/react', () => ({
    usePage: () => ({ url: '/app/locations/l1/edit', props: { errors: {}, auth: { user: null, can: {} } } }),
    useForm: (data: Record<string, unknown>) => ({ data, setData: vi.fn(), post: vi.fn(), put: vi.fn(), transform: vi.fn(), processing: false, errors: {} }),
    Link: ({ children, href, ...rest }: any) => <a href={href} {...rest}>{children}</a>,
    router: { delete: vi.fn(), get: vi.fn(), visit: vi.fn() },
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ breadcrumbs, children }: { breadcrumbs?: { label: string }[]; children: React.ReactNode }) => {
        layout.breadcrumbs = breadcrumbs;
        return <div>{children}</div>;
    },
}));

import EditLocation from '../edit';

describe('EditLocation breadcrumb', () => {
    it('labels a nameless location with the generic title', () => {
        const location = { id: 'l1', name: null } as never;
        render(<EditLocation location={location} countryOptions={[]} parentOptions={[]} managerOptions={[]} />);
        expect(layout.breadcrumbs?.at(-1)?.label).toBe('Location');
    });
});
