import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import QrScanner from 'qr-scanner';
import { Button, Dialog, Input } from '@noix-dev/brix-react';
import { classifyCameraError } from '@/plugins/scanner-camera-error';
import { t } from '@/lib/i18n';

interface Props { open: boolean; onClose: () => void }

function cameraMessage(kind: string): string {
    if (kind === 'permission') return t('scanner.dialog.permission');
    if (kind === 'not_found') return t('scanner.dialog.not_found');
    return t('scanner.dialog.generic');
}

export function ScanDialog({ open, onClose }: Props) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const scannerRef = useRef<QrScanner | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [manual, setManual] = useState('');

    const go = (code: string) => {
        if (!code) return;
        onClose();
        router.get('/app/scan/resolve', { code });
    };

    useEffect(() => {
        if (!open || !videoRef.current) return;
        // Reset any stale state from a previous open (the dialog stays mounted).
        setError(null);
        setManual('');
        const scanner = new QrScanner(videoRef.current, (result) => go(typeof result === 'string' ? result : result.data), {
            highlightScanRegion: true,
        });
        scannerRef.current = scanner;
        scanner.start().then(() => setError(null)).catch((e) => setError(cameraMessage(classifyCameraError(e))));
        return () => { scanner.stop(); scanner.destroy(); scannerRef.current = null; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    return (
        <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }} title={t('scanner.dialog.title')}
            description={t('scanner.dialog.description')}>
            <div className="space-y-4">
                <video ref={videoRef} muted playsInline className="aspect-square w-full rounded-md bg-black object-cover" />
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                <form onSubmit={(e) => { e.preventDefault(); go(manual.trim()); }} className="flex gap-2">
                    <Input value={manual} onValueChange={setManual} aria-label={t('scanner.dialog.uuid')} placeholder={t('scanner.dialog.manual')} />
                    <Button type="submit" variant="secondary">{t('scanner.dialog.open')}</Button>
                </form>
            </div>
        </Dialog>
    );
}
