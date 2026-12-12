/**
 * Input attributes that keep browsers and password managers (1Password, LastPass, Bitwarden) from
 * filling a field, unless the field names an explicit `autoComplete` (the sign-in fields do).
 */
export function autofillProps(autoComplete?: string) {
    if (autoComplete) return { autoComplete };
    return { autoComplete: 'off', 'data-1p-ignore': '', 'data-lpignore': 'true', 'data-form-type': 'other', 'data-bwignore': '' };
}
