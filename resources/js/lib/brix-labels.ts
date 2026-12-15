import { DEFAULT_UI_LABELS, type UiLabels } from '@noix-dev/brix-core';
import { t } from '@/lib/i18n';

/**
 * Brix's UiLabels from our dictionaries (lang/{en,de}/brix.php, one key per UiLabels key).
 *
 * Placeholder mapping: Brix fills `{name}` (brix-core's formatLabel), while our lang files use
 * Laravel's `:name` so the placeholder-parity test covers them. Each label's placeholder names
 * are taken from Brix's English default for that key, and only those `:name` words are turned
 * back into `{name}`; other colons (the "HH:MM" date placeholders) stay as written.
 */
export function brixLabels(): UiLabels {
    const labels = {} as Record<keyof UiLabels, string>;
    for (const key of Object.keys(DEFAULT_UI_LABELS) as (keyof UiLabels)[]) {
        const names = new Set(Array.from(DEFAULT_UI_LABELS[key].matchAll(/\{(\w+)\}/g), (m) => m[1]));
        const text = t(`brix.${key}`);
        labels[key] = names.size === 0 ? text : text.replace(/:(\w+)/g, (match, name: string) => (names.has(name) ? `{${name}}` : match));
    }
    return labels;
}
