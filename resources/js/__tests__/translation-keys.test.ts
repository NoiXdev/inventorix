import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import de from '@/lang/de.json';
import en from '@/lang/en.json';

const root = join(process.cwd(), 'resources/js');

function sources(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) return name === '__tests__' || name === 'lang' ? [] : sources(path);
        return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) && !name.endsWith('.d.ts') ? [path] : [];
    });
}

describe('translation keys', () => {
    it('every literal t()/tc() key exists in en.json', () => {
        const missing: string[] = [];
        for (const file of sources(root)) {
            const text = readFileSync(file, 'utf8');
            // Whole-literal first arguments only; template or concatenated keys cannot be checked statically.
            for (const m of text.matchAll(/(?<![\w.$])tc?\(\s*(['"`])([^'"`$\\]+)\1\s*[,)]/g)) {
                if (!(m[2] in en)) missing.push(`${file.slice(root.length + 1)}: ${m[2]}`);
            }
        }
        expect(missing).toEqual([]);
    });

    it('en.json and de.json have the same keys', () => {
        expect(Object.keys(de).sort()).toEqual(Object.keys(en).sort());
    });
});
