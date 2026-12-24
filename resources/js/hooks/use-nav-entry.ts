import { usePage } from '@inertiajs/react';
import { navEntryFor, type NavEntry } from '@/config/nav';
import { firstFilled } from '@/lib/text';

/** The nav entry of the current URL (query ignored), or null outside the nav. */
export function useNavEntry(): NavEntry | null {
    const { url } = usePage();
    return navEntryFor(url.split('?')[0]);
}

/** The eyebrow of a record page: the nav item's label, `· identifier` when there is one, linking to the list. */
export function useRecordEyebrow(identifier?: string | null, href?: string): { label: string; href: string } {
    const item = useNavEntry()?.item;
    const base = item?.label ?? '';
    const id = firstFilled(identifier);
    return { label: id ? `${base} · ${id}` : base, href: href ?? item?.href ?? '' };
}
