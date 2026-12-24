import { describe, expect, it } from 'vitest';
import { firstFilled, initialsOf } from '@/lib/text';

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
