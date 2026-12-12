/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(__dirname, '..', '..', '..');
const js = join(root, 'resources', 'js');
const read = (...path: string[]) => readFileSync(join(root, ...path), 'utf8');

/** Every source file under resources/js, tests left out. */
function sources(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) return entry.name === '__tests__' ? [] : sources(path);
        return /\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name) ? [path] : [];
    });
}

/** The files whose text matches, as paths relative to resources/js. */
const offenders = (pattern: RegExp) =>
    sources(js).filter((file) => pattern.test(readFileSync(file, 'utf8'))).map((file) => relative(js, file));

describe('Brix guards', () => {
    it('loads the three Brix stylesheets first and Tailwind only through them', () => {
        const css = read('resources', 'css', 'app-inertia.css');
        expect(css.split('\n').slice(0, 3)).toEqual([
            "@import '@noix-dev/brix-tokens';",
            "@import '@noix-dev/brix-tokens/themes/noix.css';",
            "@import '@noix-dev/brix-react/styles.css';",
        ]);
        expect(css).not.toMatch(/@import\s+['"]tailwindcss['"]/);
    });

    it.each([
        ['the old shadcn copies', /['"]@\/components\/ui\//],
        ['sonner', /['"]sonner['"]/],
        ['TanStack Table', /['"]@tanstack\/react-table['"]/],
    ])('no source file imports %s', (_name, pattern) => {
        expect(offenders(pattern)).toEqual([]);
    });

    it('no source file asks through the browser confirm dialog', () => {
        // `useConfirm`'s result is named `ask` across the app, so any bare `confirm(` is the global one.
        expect(offenders(/window\.confirm\(|(?<![\w.$])confirm\(/)).toEqual([]);
    });

    it('serves the page in English with the noix theme', () => {
        const blade = read('resources', 'views', 'app.blade.php');
        expect(blade).toContain('data-brix-theme="noix"');
        expect(blade).toContain('lang="en"');
    });
});
