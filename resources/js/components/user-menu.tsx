import { router, usePage } from '@inertiajs/react';
import { UserMenu as BrixUserMenu } from '@noix-dev/brix-react';
import { currentLocale, isLocale, t } from '@/lib/i18n';
import type { PageProps } from '@/types';

/** Each language is named in its own language, so it can be found whichever one is active. */
const LANGUAGE_NAMES: Record<string, string> = { de: 'Deutsch', en: 'English' };

export function UserMenu() {
    const { auth, locale, availableLocales } = usePage<PageProps>().props;
    const user = auth.user;
    const name = user?.name || user?.email || t('nav.account');
    const active = isLocale(locale) ? locale : currentLocale();
    const locales = availableLocales?.length ? availableLocales : ['de', 'en'];
    return (
        <BrixUserMenu
            name={name}
            secondary={user?.name ? (user.email ?? undefined) : undefined}
            items={[
                {
                    kind: 'radio',
                    id: 'locale',
                    label: t('nav.language'),
                    value: active,
                    options: locales.map((l) => ({ value: l, label: LANGUAGE_NAMES[l] ?? l })),
                },
            ]}
            leave={{ id: 'logout', label: t('nav.logout') }}
            onSelect={(id) => { if (id === 'logout') router.post('/app/logout'); }}
            onChoose={(id, value) => {
                if (id !== 'locale' || value === active || !isLocale(value)) return;
                // The dictionary is loaded once at boot, so a full reload picks up the new language.
                router.put('/app/locale', { locale: value }, { onSuccess: () => window.location.reload() });
            }}
        />
    );
}
