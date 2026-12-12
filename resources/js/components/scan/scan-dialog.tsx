import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import QrScanner from 'qr-scanner';
import { Button, Dialog, Input } from '@noix-dev/brix-react';
import { classifyCameraError } from '@/plugins/scanner-camera-error';

interface Props { open: boolean; onClose: () => void }

const MESSAGES: Record<string, string> = {
    permission: 'Camera access was denied.',
    not_found: 'No camera was found.',
    generic: 'The camera could not be started.',
};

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
        scanner.start().then(() => setError(null)).catch((e) => setError(MESSAGES[classifyCameraError(e)]));
        return () => { scanner.stop(); scanner.destroy(); scannerRef.current = null; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    return (
        <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }} title="Scan QR code"
            description="Point the camera at a QR code, or enter its UUID.">
            <div className="space-y-4">
                <video ref={videoRef} muted playsInline className="aspect-square w-full rounded-md bg-black object-cover" />
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                <form onSubmit={(e) => { e.preventDefault(); go(manual.trim()); }} className="flex gap-2">
                    <Input value={manual} onValueChange={setManual} aria-label="UUID" placeholder="Enter UUID manually" />
                    <Button type="submit" variant="secondary">Open</Button>
                </form>
            </div>
        </Dialog>
    );
}
