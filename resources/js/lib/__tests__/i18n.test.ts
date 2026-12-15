import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import en from '@/lang/en.json';
import { currentLocale, needsLocaleReload, selectPlaceholder, t, tc, useDictionary } from '@/lib/i18n';

describe('i18n', () => {
    beforeEach(() => {
        useDictionary('en', {
            'common.hello': 'Hello :name',
            'common.shout': ':Name and :NAME',
            'common.items': '{0} No items|{1} One item|[2,*] :count items',
            'common.apples': 'One apple|:count apples',
            'common.range': '{0} none|[1,3] few (:count)|[4,*] many',
            'common.prefix': ':names / :name',
        });
    });
    afterEach(() => useDictionary('en', en));

    it('replaces placeholders like Laravel', () => {
        expect(t('common.hello', { name: 'Ada' })).toBe('Hello Ada');
        expect(t('common.shout', { name: 'ada' })).toBe('Ada and ADA');
        expect(t('common.prefix', { name: 'a', names: 'b' })).toBe('b / a');
    });

    it('returns the key when it is missing', () => {
        expect(t('missing.key')).toBe('missing.key');
        expect(tc('missing.key', 3)).toBe('missing.key');
    });

    it('picks the plural form like trans_choice', () => {
        expect(tc('common.items', 0)).toBe('No items');
        expect(tc('common.items', 1)).toBe('One item');
        expect(tc('common.items', 5)).toBe('5 items');
        expect(tc('common.apples', 1)).toBe('One apple');
        expect(tc('common.apples', 0)).toBe('0 apples');
        expect(tc('common.apples', 7)).toBe('7 apples');
        expect(tc('common.range', 2)).toBe('few (2)');
        expect(tc('common.range', 9)).toBe('many');
    });

    it('reports the active locale', () => {
        useDictionary('de', {});
        expect(currentLocale()).toBe('de');
    });

    it('asks for a reload only when a visit brings another supported locale', () => {
        expect(needsLocaleReload('en', 'de')).toBe(true);
        expect(needsLocaleReload('de', 'en')).toBe(true);
        expect(needsLocaleReload('de', 'de')).toBe(false);
        expect(needsLocaleReload('fr', 'de')).toBe(false);
        expect(needsLocaleReload(undefined, 'de')).toBe(false);
    });

    it('keeps the label case in German select placeholders and lowercases it in English', () => {
        useDictionary('en', { 'common.select': 'Select :label…' });
        expect(selectPlaceholder('Location')).toBe('Select location…');
        useDictionary('de', { 'common.select': ':label auswählen …' });
        expect(selectPlaceholder('Standort')).toBe('Standort auswählen …');
    });
});
