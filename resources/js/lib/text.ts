/** The first value with more than blanks in it, trimmed. */
export function firstFilled(...values: (string | null | undefined)[]): string | null {
    for (const value of values) {
        const trimmed = value?.trim();
        if (trimmed) return trimmed;
    }
    return null;
}
