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

const CONFIRM = /\b(?:window|globalThis|self)\s*\.\s*confirm\s*\(|(?<![\w.$])confirm\s*\(/;
const SONNER = /['"]sonner(?:\/[^'"]*)?['"]/;

describe('guard patterns', () => {
    it.each(['window.confirm(', 'window.confirm (', 'window . confirm(', 'globalThis.confirm(', 'self.confirm(', 'confirm(', 'confirm (', 'if (confirm("x"))'])(
        'confirm pattern matches %s', (code) => { expect(CONFIRM.test(code)).toBe(true); });

    it.each(['ask(', 'onConfirm(', 'useConfirm(', 'props.confirm(', 'confirmLabel(', 'await ask({ title })'])(
        'confirm pattern ignores %s', (code) => { expect(CONFIRM.test(code)).toBe(false); });

    it.each(["from 'sonner'", 'from "sonner"', "from 'sonner/dist/styles'", "import('sonner/x')"])(
        'sonner pattern matches %s', (code) => { expect(SONNER.test(code)).toBe(true); });

    it.each(["from '@/lib/notify'", "from 'sonnerx'", "'my-sonner'"])(
        'sonner pattern ignores %s', (code) => { expect(SONNER.test(code)).toBe(false); });
});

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
        ['sonner', SONNER],
        ['TanStack Table', /['"]@tanstack\/react-table['"]/],
    ])('no source file imports %s', (_name, pattern) => {
        expect(offenders(pattern)).toEqual([]);
    });

    it('no source file asks through the browser confirm dialog', () => {
        // `useConfirm`'s result is named `ask` across the app, so any bare `confirm(` is the global one.
        expect(offenders(CONFIRM)).toEqual([]);
    });

    it('serves the page in English with the noix theme', () => {
        const blade = read('resources', 'views', 'app.blade.php');
        expect(blade).toContain('data-brix-theme="noix"');
        expect(blade).toContain('lang="en"');
    });
});
