import { describe, expect, it } from 'vitest';
import { navGroups } from '@/config/nav';

const items = navGroups.flatMap((g) => g.items);
const activeFor = (path: string) => items.filter((i) => i.match(path)).map((i) => i.label);

describe('nav active matching', () => {
    it('marks only Fieldsets active on the fieldsets pages', () => {
        expect(activeFor('/app/custom-fieldsets')).toEqual(['Fieldsets']);
        expect(activeFor('/app/custom-fieldsets/abc/edit')).toEqual(['Fieldsets']);
    });

    it('marks only Custom fields active on the custom fields pages', () => {
        expect(activeFor('/app/custom-fields')).toEqual(['Custom fields']);
        expect(activeFor('/app/custom-fields/create')).toEqual(['Custom fields']);
    });

    it('keeps Assets and Audit apart', () => {
        expect(activeFor('/app/assets')).toEqual(['Assets']);
        expect(activeFor('/app/assets/abc')).toEqual(['Assets']);
        expect(activeFor('/app/assets/audit')).toEqual(['Audit']);
    });

    it('marks exactly one entry for every entry href', () => {
        for (const item of items) {
            expect(activeFor(item.href), item.href).toEqual([item.label]);
        }
    });
});
