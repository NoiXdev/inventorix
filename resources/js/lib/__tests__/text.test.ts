import { describe, expect, it } from 'vitest';
import { firstFilled, initialsOf, isFilled } from '@/lib/text';

describe('firstFilled', () => {
    it('returns the first value with more than blanks in it, trimmed', () => {
        expect(firstFilled(null, '', '   ', ' Laptop ', 'Other')).toBe('Laptop');
    });

    it('returns null when nothing is filled', () => {
        expect(firstFilled(undefined, null, ' ')).toBeNull();
        expect(firstFilled()).toBeNull();
    });
});

describe('initialsOf', () => {
    it('takes the first letters of the first two words', () => {
        expect(initialsOf('Dell Latitude 7440')).toBe('DL');
        expect(initialsOf('Ölfilter')).toBe('Ö');
        expect(initialsOf('   ')).toBe('');
    });
});

describe('isFilled', () => {
    it('is true for a string with more than blanks in it', () => {
        expect(isFilled('Acme')).toBe(true);
    });

    it('is false for blanks, empty strings and missing values', () => {
        expect(isFilled('  ')).toBe(false);
        expect(isFilled('')).toBe(false);
        expect(isFilled(null)).toBe(false);
        expect(isFilled(undefined)).toBe(false);
    });

    it('filters a list down to the filled values', () => {
        expect(['a', null, ' ', 'b'].filter(isFilled)).toEqual(['a', 'b']);
    });
});
