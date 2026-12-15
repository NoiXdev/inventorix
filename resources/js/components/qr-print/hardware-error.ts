import { t } from '@/lib/i18n';

/**
 * A printer (WebUSB) failure for the user: the translated message for `key`, then the technical
 * detail the transport threw (English, from the browser or the device), when there is one.
 */
export function hardwareError(key: string, error: unknown): string {
    const detail = error instanceof Error ? error.message.trim() : '';
    return detail ? `${t(key)} ${t('qr_print.error_detail', { detail })}` : t(key);
}
