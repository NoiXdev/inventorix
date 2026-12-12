import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PermissionMatrix, type CatalogueSection } from '../permission-matrix';

const catalogue: CatalogueSection[] = [
    { section: 'global', label: 'Global', permissions: [{ value: 'superuser', label: 'Superuser' }, { value: 'admin', label: 'Admin' }] },
    { section: 'assets', label: 'Assets', permissions: [{ value: 'assets.view', label: 'View' }, { value: 'assets.edit', label: 'Edit' }] },
];

describe('PermissionMatrix', () => {
    it('grant mode: "all" in the assets row grants every assets.* permission', () => {
        const onChange = vi.fn();
        render(<PermissionMatrix catalogue={catalogue} mode="grant" value={{}} onChange={onChange} />);
        fireEvent.click(screen.getByRole('checkbox', { name: 'All Assets' }));
        expect(onChange).toHaveBeenCalledWith({ 'assets.view': 1, 'assets.edit': 1 });
    });

    it('grant mode: toggling a checkbox adds and removes the key', () => {
        const onChange = vi.fn();
        const { rerender } = render(<PermissionMatrix catalogue={catalogue} mode="grant" value={{}} onChange={onChange} />);
        fireEvent.click(screen.getByRole('checkbox', { name: 'Assets View' }));
        expect(onChange).toHaveBeenLastCalledWith({ 'assets.view': 1 });
        rerender(<PermissionMatrix catalogue={catalogue} mode="grant" value={{ 'assets.view': 1 }} onChange={onChange} />);
        fireEvent.click(screen.getByRole('checkbox', { name: 'Assets View' }));
        expect(onChange).toHaveBeenLastCalledWith({});
    });

    it('hidePrivileged hides the superuser and admin controls', () => {
        render(<PermissionMatrix catalogue={catalogue} mode="grant" value={{}} onChange={() => {}} hidePrivileged />);
        expect(screen.queryByRole('checkbox', { name: 'Global Superuser' })).toBeNull();
        expect(screen.getByRole('checkbox', { name: 'Assets View' })).toBeInTheDocument();
    });

    it('tristate mode cycles inherit -> grant -> deny, omitting inherit keys', () => {
        const onChange = vi.fn();
        const { rerender } = render(<PermissionMatrix catalogue={catalogue} mode="tristate" value={{}} onChange={onChange} />);
        const group = () => screen.getByRole('radiogroup', { name: 'Assets View' });

        fireEvent.click(within(group()).getByRole('radio', { name: 'Grant' }));
        expect(onChange).toHaveBeenLastCalledWith({ 'assets.view': 1 });

        rerender(<PermissionMatrix catalogue={catalogue} mode="tristate" value={{ 'assets.view': 1 }} onChange={onChange} />);
        fireEvent.click(within(group()).getByRole('radio', { name: 'Deny' }));
        expect(onChange).toHaveBeenLastCalledWith({ 'assets.view': -1 });

        rerender(<PermissionMatrix catalogue={catalogue} mode="tristate" value={{ 'assets.view': -1 }} onChange={onChange} />);
        fireEvent.click(within(group()).getByRole('radio', { name: 'Inherit' }));
        expect(onChange).toHaveBeenLastCalledWith({});
    });

    it('tristate mode shows the effective source', () => {
        render(<PermissionMatrix catalogue={catalogue} mode="tristate" value={{}} onChange={() => {}}
            effective={{ 'assets.view': { granted: true, via: 'IT-Admin' } }} />);
        expect(screen.getByText('Granted by IT-Admin')).toBeInTheDocument();
    });

    it('tristate mode: the group is one tab stop and the arrow keys choose', () => {
        const onChange = vi.fn();
        render(<PermissionMatrix catalogue={catalogue} mode="tristate" value={{}} onChange={onChange} />);
        const group = screen.getByRole('radiogroup', { name: 'Assets View' });
        const inherit = within(group).getByRole('radio', { name: 'Inherit' });
        expect(inherit).toHaveAttribute('aria-checked', 'true');
        expect(inherit).toHaveAttribute('tabindex', '0');
        expect(within(group).getByRole('radio', { name: 'Grant' })).toHaveAttribute('tabindex', '-1');
        fireEvent.keyDown(inherit, { key: 'ArrowRight' });
        expect(onChange).toHaveBeenLastCalledWith({ 'assets.view': 1 });
    });

    it('notes what superuser and admin mean', () => {
        render(<PermissionMatrix catalogue={catalogue} mode="grant" value={{}} onChange={() => {}} />);
        expect(screen.getByText('Full access to everything, including settings and groups.')).toBeInTheDocument();
        expect(screen.getByText('Everything except superuser-only actions.')).toBeInTheDocument();
    });

    it('tristate mode tints a chosen Deny in the danger role, unlike a chosen Grant', () => {
        const { rerender } = render(<PermissionMatrix catalogue={catalogue} mode="tristate" value={{ 'assets.view': -1 }} onChange={() => {}} />);
        const group = () => screen.getByRole('radiogroup', { name: 'Assets View' });
        expect(within(group()).getByRole('radio', { name: 'Deny' })).toHaveAttribute('aria-checked', 'true');
        expect(group()).toHaveAttribute('data-choice', 'deny');
        expect(group()).toHaveClass('[&_[aria-checked=true]]:border-destructive');
        rerender(<PermissionMatrix catalogue={catalogue} mode="tristate" value={{ 'assets.view': 1 }} onChange={() => {}} />);
        expect(group()).toHaveAttribute('data-choice', 'grant');
        expect(group()).not.toHaveClass('[&_[aria-checked=true]]:border-destructive');
    });
});
