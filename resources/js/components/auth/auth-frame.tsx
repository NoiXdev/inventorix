import type { ReactNode } from 'react';
import { router } from '@inertiajs/react';
import { FrameSplit, SegmentedChoice } from '@noix-dev/brix-react';
import { currentLocale, isLocale, t } from '@/lib/i18n';

/** Each language is named in its own language, so it can be found whichever one is active. */
const LANGUAGES = [{ value: 'de', label: 'Deutsch' }, { value: 'en', label: 'English' }];

/** The guest's language choice; saved in the session and applied by a full reload. */
function LanguageChoice() {
    const active = currentLocale();
    return (
        <SegmentedChoice
            groupLabel={t('nav.language')}
            options={LANGUAGES}
            value={active}
            onValueChange={(value) => {
                if (value === active || !isLocale(value)) return;
                router.put('/app/guest-locale', { locale: value }, { onSuccess: () => window.location.reload() });
            }}
        />
    );
}

/** The Inventorix mark: an isometric box, drawn inline like the Brix icons. */
export function InventorixMark({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round"
            className={className} aria-hidden="true">
            <path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7Z" />
            <path d="M3.5 7 12 11.5 20.5 7M12 11.5v10" />
        </svg>
    );
}

/**
 * The brand region of the Brix "Login · brand panel" frame: logo on top, claim in the middle,
 * small print at the bottom. Below 640px of frame width it becomes a band above the form,
 * keeping only the logo and the claim.
 */
function BrandPanel() {
    return (
        <div className="flex h-full flex-col justify-between gap-4 bg-primary p-12 text-primary-foreground @max-[640px]/frame-split:p-6">
            <div className="flex items-center gap-3 font-heading text-lg font-bold">
                <InventorixMark className="size-8" />
                Inventorix
            </div>
            <div>
                <p className="max-w-[16ch] font-heading text-3xl leading-tight font-bold @max-[640px]/frame-split:max-w-none @max-[640px]/frame-split:text-lg">
                    {t('auth.brand.claim')}
                </p>
                <p className="mt-3 max-w-[38ch] opacity-85 @max-[640px]/frame-split:hidden">
                    {t('auth.brand.text')}
                </p>
            </div>
            <small className="text-xs opacity-70 @max-[640px]/frame-split:hidden">
                &copy; {new Date().getFullYear()} Inventorix
            </small>
        </div>
    );
}

interface AuthFrameProps {
    title: string;
    description?: ReactNode;
    children: ReactNode;
}

/** Guest pages (sign in, set password) in the Brix split frame: brand panel 55, form 45. */
export function AuthFrame({ title, description, children }: AuthFrameProps) {
    return (
        <FrameSplit
            className="h-dvh bg-background"
            brand={<BrandPanel />}
            form={
                <div className="grid w-full max-w-[360px] gap-6">
                    <div className="flex justify-end">
                        <LanguageChoice />
                    </div>
                    <div>
                        <h1 className="font-heading text-2xl leading-tight font-bold">{title}</h1>
                        {description && <p className="mt-2 text-muted-foreground">{description}</p>}
                    </div>
                    {children}
                </div>
            }
        />
    );
}
