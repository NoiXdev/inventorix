import { Link, usePage } from '@inertiajs/react';
import { SaveBar } from '@noix-dev/brix-react';
import type { ComponentProps, FormEvent, ReactNode } from 'react';
import AppLayout from '@/layouts/app-layout';
import { navEntryFor } from '@/config/nav';
import { t } from '@/lib/i18n';
import type { BreadcrumbItem } from '@/types';
import { PageCard } from './page-card';
import { IconTile, PageHead } from './page-head';

/** Brix does not export the type by name, so it is read off the bar's props. */
export type SaveBarState = ComponentProps<typeof SaveBar>['state'];

/** The save bar's state for an Inertia form; a running request wins over errors, errors over dirt. */
export function saveBarState(f: { processing: boolean; isDirty: boolean; hasErrors: boolean }): SaveBarState {
    if (f.processing) return 'saving';
    if (f.hasErrors) return 'error';
    if (f.isDirty) return 'dirty';
    return 'clean';
}

export interface FormPageProps {
    title: string;
    breadcrumbs: BreadcrumbItem[];
    eyebrow: { label: string; href: string };
    onSubmit: (e: FormEvent) => void;
    state: SaveBarState;
    /** Shown by the save bar on 'error'. */
    error?: string;
    /** Where Cancel goes: the record or the list. */
    cancelHref: string;
    /** Resets the form. */
    onDiscard: () => void;
    /** `<FormSection>`s. */
    children: ReactNode;
}

/**
 * A form page: one card holding the head, the form with its sections and a sticky save bar with a
 * single Save (it saves and closes) and Cancel.
 */
export function FormPage({
    title,
    breadcrumbs,
    eyebrow,
    onSubmit,
    state,
    error,
    cancelHref,
    onDiscard,
    children,
}: FormPageProps) {
    const { url } = usePage();
    const entry = navEntryFor(url.split('?')[0]);

    return (
        <AppLayout title={title} breadcrumbs={breadcrumbs} pageHeader={false}>
            <PageCard shape>
                <PageHead
                    title={title}
                    eyebrow={eyebrow}
                    leading={entry ? <IconTile icon={entry.item.icon} /> : undefined}
                />
                <form
                    onSubmit={(e) => {
                        // Brix only guards the Save button while saving; Enter in a field still submits natively.
                        if (state === 'saving') {
                            e.preventDefault();
                            return;
                        }
                        onSubmit(e);
                    }}
                >
                    {children}
                    <SaveBar
                        persistent
                        discardable
                        single
                        state={state}
                        error={error}
                        onDiscard={onDiscard}
                        secondary={
                            <Link href={cancelHref} className="text-muted-foreground hover:text-foreground text-[13px] font-medium">
                                {t('common.cancel')}
                            </Link>
                        }
                    />
                </form>
            </PageCard>
        </AppLayout>
    );
}

/** A group of fields: heading and hint in a 220px column from 1024px up, the fields in two columns. */
export function FormSection({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
    return (
        <section
            data-slot="form-section"
            className="border-border grid gap-4 border-t px-4 py-5 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-8"
        >
            <div>
                <h2 className="text-[13.5px] font-semibold">{title}</h2>
                {description && <p className="text-muted-foreground mt-1 text-[12.5px]">{description}</p>}
            </div>
            <div className="grid content-start gap-4 md:grid-cols-2">{children}</div>
        </section>
    );
}
