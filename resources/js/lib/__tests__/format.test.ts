import { afterEach, describe, expect, it } from 'vitest';
import en from '@/lang/en.json';
import { useDictionary } from '@/lib/i18n';
import { datePickerFormat, formatDate, formatDateTime, formatMoney, formatNumber } from '@/lib/format';

describe('format', () => {
    afterEach(() => useDictionary('en', en));

    it('formats for German', () => {
        useDictionary('de', {});
        expect(formatMoney('1234.5')).toBe('1.234,50');
        expect(formatNumber(1234567)).toBe('1.234.567');
        expect(formatDate('2026-12-15')).toBe('15.12.2026');
        expect(formatDateTime('2026-12-15T14:05:00')).toBe('15.12.2026, 14:05');
    });

    it('formats for English (en-GB)', () => {
        useDictionary('en', {});
        expect(formatMoney(1234.5)).toBe('1,234.50');
        expect(formatNumber('1234.567', 1)).toBe('1,234.6');
        expect(formatDate('2026-12-15')).toBe('15/12/2026');
        expect(formatDate('2026-12-15T10:00:00')).toBe('15/12/2026');
        expect(formatDateTime('2026-12-15 14:05:00')).toBe('15/12/2026, 14:05');
    });

    it('renders a dash for empty values', () => {
        expect(formatMoney(null)).toBe('—');
        expect(formatMoney('')).toBe('—');
        expect(formatNumber(null)).toBe('—');
        expect(formatDate(null)).toBe('—');
        expect(formatDateTime('')).toBe('—');
    });

    it('gives the date picker format of the locale', () => {
        useDictionary('de', {});
        expect(datePickerFormat()).toBe('DD.MM.YYYY');
        useDictionary('en', {});
        expect(datePickerFormat()).toBe('DD/MM/YYYY');
    });
});
