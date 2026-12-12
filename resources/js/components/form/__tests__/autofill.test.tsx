import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TextField } from '../text-field';
import { PasswordField } from '../password-field';

const HINTS = { 'data-1p-ignore': '', 'data-lpignore': 'true', 'data-form-type': 'other', 'data-bwignore': '' };

describe.each([
    ['TextField', TextField],
    ['PasswordField', PasswordField],
])('%s autofill suppression', (_name, Field) => {
    it('suppresses autofill and password managers by default', () => {
        render(<Field id="f" label="F" value="" onChange={() => {}} />);
        const input = screen.getByLabelText('F');
        expect(input).toHaveAttribute('autocomplete', 'off');
        for (const [attr, value] of Object.entries(HINTS)) expect(input).toHaveAttribute(attr, value);
    });

    it('honors an explicit autoComplete and drops the ignore hints', () => {
        render(<Field id="f" label="F" value="" onChange={() => {}} autoComplete="username" />);
        const input = screen.getByLabelText('F');
        expect(input).toHaveAttribute('autocomplete', 'username');
        for (const attr of Object.keys(HINTS)) expect(input).not.toHaveAttribute(attr);
    });
});
