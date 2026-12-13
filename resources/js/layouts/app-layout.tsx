import { Head, usePage } from '@inertiajs/react';
import { useEffect, type ReactNode } from 'react';
import { FrameSidebar, PageHeader, ToastHost } from '@noix-dev/brix-react';
import { AppSidebar } from '@/components/app-sidebar';
import { AppTopbar } from '@/components/app-topbar';
import { ImportResult } from '@/components/import/import-result';
import { ConfirmProvider } from '@/hooks/use-confirm';
import { notify } from '@/lib/notify';
import type { BreadcrumbItem, PageProps } from '@/types';

interface Props {
    title: string;
    breadcrumbs?: BreadcrumbItem[];
    description?: string;
    /** Status badges beside the title (a record's state, "Archived"). */
    badges?: ReactNode;
    actions?: ReactNode;
    children: ReactNode;
}

/** The toast stack and the confirm dialog; every page draws them once, through its layout. */
export function FeedbackHosts() {
    return (
        <>
            <ToastHost />
            <ConfirmProvider />
        </>
    );
}

export default function AppLayout({ title, breadcrumbs, description, badges, actions, children }: Props) {
    const { url, props } = usePage<PageProps>();
    const flash = props.flash;

    useEffect(() => {
        if (flash?.success) notify.success(flash.success);
        if (flash?.error) notify.error(flash.error);
        if (flash?.warning) notify.warning(flash.warning);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [flash?.success, flash?.error, flash?.warning]);

    return (
        <>
            <Head title={title} />
            <FrameSidebar
                className="h-screen"
                bar={<AppTopbar breadcrumbs={breadcrumbs} />}
                nav={<AppSidebar className="max-md:hidden" />}
                scrollKey={url.split('?')[0]}
            >
                <main className="space-y-6">
                    <PageHeader title={title} description={description} badges={badges} actions={actions} />
                    {props.importResult && <ImportResult result={props.importResult} />}
                    {children}
                </main>
            </FrameSidebar>
            <FeedbackHosts />
        </>
    );
}
