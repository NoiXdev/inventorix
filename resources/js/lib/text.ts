/** The first value with more than blanks in it, trimmed. */
export function firstFilled(...values: (string | null | undefined)[]): string | null {
    for (const value of values) {
        const trimmed = value?.trim();
        if (trimmed) return trimmed;
    }
    return null;
}

/** The first letters of the first two words, for the avatar of a record without a picture. */
export function initialsOf(title: string): string {
    return title.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => [...word][0]).join('').toUpperCase();
}
