import { Callout } from '@noix-dev/brix-react';
import { t, tc } from '@/lib/i18n';

export interface ImportRow {
    row: number;
    message: string;
}

export interface ImportResultData {
    imported: number;
    failed: ImportRow[];
    warnings?: ImportRow[];
}

/** The outcome of the last import: imported count, failed rows and warnings, by spreadsheet line. */
export function ImportResult({ result }: { result: ImportResultData }) {
    const warnings = result.warnings ?? [];
    const parts = [t('imports.result.imported', { count: result.imported })];
    if (result.failed.length) parts.push(t('imports.result.failed', { count: result.failed.length }));
    if (warnings.length) parts.push(tc('imports.result.warnings', warnings.length));

    return (
        <Callout role="status" tone={result.failed.length || warnings.length ? 'warning' : 'success'} title={`${parts.join(', ')}.`}>
            {result.failed.length > 0 && (
                <ul aria-label={t('imports.result.failed_rows')} className="max-h-48 space-y-1 overflow-y-auto">
                    {result.failed.map((f, i) => <li key={`f${i}`}>{t('imports.result.row', { row: f.row, message: f.message })}</li>)}
                </ul>
            )}
            {warnings.length > 0 && (
                <ul aria-label={t('imports.result.warnings_list')} className="mt-2 max-h-48 space-y-1 overflow-y-auto">
                    {warnings.map((w, i) => <li key={`w${i}`}>{t('imports.result.row', { row: w.row, message: w.message })}</li>)}
                </ul>
            )}
        </Callout>
    );
}
