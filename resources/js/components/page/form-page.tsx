import { Link } from '@inertiajs/react';
import { Button, SaveBar } from '@noix-dev/brix-react';
import type { ComponentProps, FormEvent, ReactNode } from 'react';
import AppLayout from '@/layouts/app-layout';
import { useNavEntry } from '@/hooks/use-nav-entry';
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
    /** Resets the form. Not used by the task bar, which has no Discard. */
    onDiscard?: () => void;
    /**
     * For pages that do something other than save (check out, check in, bulk update): a task bar with
     * one named submit button replaces the save bar. A disabled action also blocks Enter in a field.
     */
    action?: { label: string; disabled?: boolean; /** Drawn directly before the submit button, e.g. a wizard's Back. */ before?: ReactNode };
    /** Buttons for the page head, next to the title. */
    actions?: ReactNode;
    /** `<FormSection>`s. */
    children: ReactNode;
}

/**
 * A form page: one card holding the head, the form with its sections and a sticky bar at the foot.
 * Without `action` that is the save bar: a single Save (it saves and closes), Discard and Cancel.
 * With `action` it is the task bar: Cancel at the start, the error text beside it and one named
 * submit button at the end. Both bars keep Cancel at the start.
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
    action,
    actions,
    children,
}: FormPageProps) {
    const entry = useNavEntry();
    const cancel = (
        <Link href={cancelHref} className="text-muted-foreground hover:text-foreground text-[13px] font-medium">
            {t('common.cancel')}
        </Link>
    );

    return (
        <AppLayout title={title} breadcrumbs={breadcrumbs} pageHeader={false}>
            <PageCard shape>
                <PageHead
                    title={title}
                    eyebrow={eyebrow}
                    leading={entry ? <IconTile icon={entry.item.icon} /> : undefined}
                    actions={actions}
                />
                <form
                    onSubmit={(e) => {
                        // Brix only guards the Save button while saving; Enter in a field still submits natively.
                        if (state === 'saving' || action?.disabled) {
                            e.preventDefault();
                            return;
                        }
                        onSubmit(e);
                    }}
                >
                    {children}
                    {action ? (
                        <div
                            data-slot="task-bar"
                            className="bg-card border-border sticky bottom-0 z-10 flex items-center gap-3 rounded-b-xl border-t px-[18px] pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))]"
                        >
                            {cancel}
                            {state === 'error' && error && (
                                <p role="alert" className="text-destructive text-[13px]">
                                    {error}
                                </p>
                            )}
                            <div className="ms-auto flex items-center gap-2">
                                {action.before}
                                <Button type="submit" loading={state === 'saving'} disabled={action.disabled}>
                                    {action.label}
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <SaveBar
                            persistent
                            discardable
                            single
                            state={state}
                            error={error}
                            onDiscard={onDiscard}
                            secondary={cancel}
                        />
                    )}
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
            <div className="grid content-start items-start gap-4 md:grid-cols-2">{children}</div>
        </section>
    );
}
