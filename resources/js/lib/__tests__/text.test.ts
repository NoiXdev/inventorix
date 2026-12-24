import { describe, expect, it } from 'vitest';
import { firstFilled } from '@/lib/text';

describe('firstFilled', () => {
    it('returns the first value with more than blanks in it, trimmed', () => {
        expect(firstFilled(null, '', '   ', ' Laptop ', 'Other')).toBe('Laptop');
    });

    it('returns null when nothing is filled', () => {
        expect(firstFilled(undefined, null, ' ')).toBeNull();
        expect(firstFilled()).toBeNull();
    });
});
