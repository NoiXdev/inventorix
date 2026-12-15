/**
 * Frontend translations. The dictionaries are `resources/js/lang/{locale}.json`, generated from
 * `lang/{locale}/*.php` by `php artisan lang:export` (keys are "<file>.<dot.path>").
 *
 * The dictionary is loaded once before the app renders (see app.tsx); switching the language
 * reloads the page. So t()/tc() must never be called at module scope: modules evaluate before
 * loadLocale() has run. Static config stores keys, or is a function called at render.
 */

export type Locale = 'de' | 'en';

export const LOCALES: readonly Locale[] = ['de', 'en'];

/** Mirrors App\Support\Locale\Locales::intlTag(). */
export function intlTag(locale: Locale): string {
    return locale === 'en' ? 'en-GB' : 'de-DE';
}

export function isLocale(value: unknown): value is Locale {
    return value === 'de' || value === 'en';
}

let activeLocale: Locale = 'de';
let dictionary: Record<string, string> = {};

const loaders = import.meta.glob<{ default: Record<string, string> }>('../lang/*.json');

/** Loads the generated dictionary for `locale` and makes it the active one. */
export async function loadLocale(locale: Locale): Promise<void> {
    const loader = loaders[`../lang/${locale}.json`];
    if (!loader) throw new Error(`No dictionary for locale "${locale}".`);
    const module = await loader();
    useDictionary(locale, module.default);
}

/** Sets the active locale and dictionary synchronously (test setup, or after loadLocale). Not a React hook. */
export function useDictionary(locale: Locale, dict: Record<string, string>): void {
    activeLocale = locale;
    dictionary = dict;
}

export function currentLocale(): Locale {
    return activeLocale;
}

/**
 * Whether a page brought by an Inertia visit renders in another locale than the loaded dictionary
 * (login, logout, a changed own or default language): then the page must reload to load it.
 */
export function needsLocaleReload(pageLocale: unknown, active: Locale): boolean {
    return isLocale(pageLocale) && pageLocale !== active;
}

type Replace = Record<string, string | number>;

const ucfirst = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Fills `:name` placeholders like Laravel: `:name` takes the value, `:Name` the value with its
 * first letter upper-cased and `:NAME` the value upper-cased. A placeholder is a whole word, so
 * `:names` is never filled by `name`; an unknown placeholder stays as written.
 */
function replacePlaceholders(text: string, replace: Replace): string {
    const keys = Object.keys(replace);
    if (keys.length === 0) return text;
    const map = new Map<string, string>();
    for (const key of keys) map.set(key, String(replace[key]));
    for (const key of keys) {
        const value = String(replace[key]);
        if (!map.has(ucfirst(key))) map.set(ucfirst(key), ucfirst(value));
        if (!map.has(key.toUpperCase())) map.set(key.toUpperCase(), value.toUpperCase());
    }
    return text.replace(/:(\w+)/g, (match, word: string) => map.get(word) ?? match);
}

/** Translates `key`; a key missing from the dictionary is returned as is. */
export function t(key: string, replace: Replace = {}): string {
    const line = dictionary[key];
    if (line === undefined) return key;
    return replacePlaceholders(line, replace);
}

/** Laravel MessageSelector: an explicit `{n}` / `[a,b]` / `[a,*]` condition, else the plural rule. */
function choose(line: string, count: number): string {
    const segments = line.split('|');
    for (const segment of segments) {
        const m = /^\s*[{[]([^{}[\]]*)[}\]]\s*([\s\S]*)$/.exec(segment);
        if (!m) continue;
        const condition = m[1];
        if (condition.includes(',')) {
            const [from, to] = condition.split(',', 2).map((s) => s.trim());
            const fromOk = from === '*' || count >= Number(from);
            const toOk = to === '*' || count <= Number(to);
            if (fromOk && toOk) return m[2];
        } else if (Number(condition.trim()) === count) {
            return m[2];
        }
    }
    const stripped = segments.map((s) => s.replace(/^\s*[{[]([^{}[\]]*)[}\]]\s*/, ''));
    if (stripped.length === 1) return stripped[0];
    // German and English share Laravel's rule: index 0 for exactly one, 1 otherwise.
    const index = count === 1 ? 0 : 1;
    return stripped[index] ?? stripped[0];
}

/** Laravel `trans_choice`: picks the form for `count` and fills in `:count` automatically. */
export function tc(key: string, count: number, replace: Replace = {}): string {
    const line = dictionary[key];
    if (line === undefined) return key;
    return replacePlaceholders(choose(line, count).trim(), { count, ...replace });
}

/**
 * The "Select …" placeholder of a select for `label`. English lowercases the label inside the
 * sentence ("Select location…"); German keeps it, since nouns are capitalised ("Standort auswählen …").
 */
export function selectPlaceholder(label: string): string {
    return t('common.select', { label: activeLocale === 'en' ? label.toLowerCase() : label });
}
