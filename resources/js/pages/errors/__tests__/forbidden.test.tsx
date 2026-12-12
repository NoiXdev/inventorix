import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@inertiajs/react', () => ({
    Link: ({ href, children, ...rest }: any) => <a href={href} {...rest}>{children}</a>,
}));
vi.mock('@/layouts/app-layout', () => ({
    default: ({ title, children }: { title: string; children: React.ReactNode }) => <div><h1>{title}</h1>{children}</div>,
}));

import Forbidden from '../forbidden';

describe('Forbidden page', () => {
    it('explains the missing permission under the layout heading and links back', () => {
        render(<Forbidden />);
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(screen.getByRole('heading', { level: 2, name: "You don't have access to this page" })).toBeInTheDocument();
        expect(screen.getByText(/Ask an administrator/)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Back to the dashboard' })).toHaveAttribute('href', '/app');
    });
});
