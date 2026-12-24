import { router } from '@inertiajs/react';
import { Button } from '@noix-dev/brix-react';
import { useConfirm } from '@/hooks/use-confirm';
import { t } from '@/lib/i18n';

/** The red Delete button of a detail head: it always asks first, and sends nothing before the answer is yes. */
export function DeleteAction({ label, confirmTitle, url }: { label: string; confirmTitle: string; url: string }) {
    const ask = useConfirm();
    return (
        <Button
            variant="destructive"
            onClick={async () => {
                if (await ask({ title: confirmTitle, confirmLabel: t('common.delete'), destructive: true })) router.delete(url);
            }}
        >
            {label}
        </Button>
    );
}
