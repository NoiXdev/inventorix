/** The first value with more than blanks in it, trimmed. */
export function firstFilled(...values: (string | null | undefined)[]): string | null {
    for (const value of values) {
        const trimmed = value?.trim();
        if (trimmed) return trimmed;
    }
    return null;
}

/** A string with more than blanks in it, the type guard behind list sub-lines. */
export function isFilled(value: string | null | undefined): value is string {
    return !!value && value.trim() !== '';
}

/** The first letters of the first two words, for the avatar of a record without a picture. */
export function initialsOf(title: string): string {
    return title.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => [...word][0]).join('').toUpperCase();
}
