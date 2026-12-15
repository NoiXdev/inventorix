import { DEFAULT_UI_LABELS } from '@noix-dev/brix-core';
import { afterEach, describe, expect, it } from 'vitest';
import de from '@/lang/de.json';
import en from '@/lang/en.json';
import { brixLabels } from '@/lib/brix-labels';
import { useDictionary } from '@/lib/i18n';

describe('brixLabels', () => {
    afterEach(() => useDictionary('en', en));

    it('reproduces Brix\'s English defaults exactly, {placeholders} included', () => {
        expect(brixLabels()).toEqual(DEFAULT_UI_LABELS);
    });

    it('serves the German set with Brix placeholders and literal colons intact', () => {
        useDictionary('de', de);
        const labels = brixLabels();
        expect(Object.keys(labels).sort()).toEqual(Object.keys(DEFAULT_UI_LABELS).sort());
        expect(labels.tableExpandRowNamed).toContain('{row}');
        expect(labels.datePlaceholderTime).toBe('HH:MM');
        expect(Object.values(labels).some((v) => /:[a-z]/i.test(v.replace(/HH:MM/g, '')))).toBe(false);
    });
});
