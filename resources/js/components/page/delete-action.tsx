import { router } from '@inertiajs/react';
import { Button } from '@noix-dev/brix-react';
import { DisabledReason } from '@/components/disabled-reason';
import { useConfirm } from '@/hooks/use-confirm';
import { t } from '@/lib/i18n';

/**
 * The red Delete button of a detail head: it always asks first, and sends nothing before the answer
 * is yes. With a `blockedReason` the button is drawn disabled with that reason and asks nothing.
 */
export function DeleteAction({
    label,
    confirmTitle,
    url,
    blockedReason = null,
    onError,
}: {
    label: string;
    confirmTitle: string;
    url: string;
    blockedReason?: string | null;
    /** Called with the server's errors when it refuses the delete. */
    onError?: (errors: Record<string, string>) => void;
}) {
    const ask = useConfirm();
    return (
        <DisabledReason reason={blockedReason}>
            {(describedBy) => (
                <Button
                    variant="destructive"
                    disabled={blockedReason !== null}
                    aria-describedby={describedBy}
                    onClick={async () => {
                        if (await ask({ title: confirmTitle, confirmLabel: t('common.delete'), destructive: true })) {
                            if (onError) router.delete(url, { onError });
                            else router.delete(url);
                        }
                    }}
                >
                    {label}
                </Button>
            )}
        </DisabledReason>
    );
}
