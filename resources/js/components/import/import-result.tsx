import { Callout } from '@noix-dev/brix-react';

export interface ImportRow {
    row: number;
    message: string;
}

export interface ImportResultData {
    imported: number;
    failed: ImportRow[];
    warnings?: ImportRow[];
}

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** The outcome of the last import: imported count, failed rows and warnings, by spreadsheet line. */
export function ImportResult({ result }: { result: ImportResultData }) {
    const warnings = result.warnings ?? [];
    const parts = [`Imported ${result.imported}`];
    if (result.failed.length) parts.push(`${result.failed.length} failed`);
    if (warnings.length) parts.push(count(warnings.length, 'warning'));

    return (
        <Callout role="status" tone={result.failed.length || warnings.length ? 'warning' : 'success'} title={`${parts.join(', ')}.`}>
            {result.failed.length > 0 && (
                <ul aria-label="Failed rows" className="max-h-48 space-y-1 overflow-y-auto">
                    {result.failed.map((f, i) => <li key={`f${i}`}>Row {f.row}: {f.message}</li>)}
                </ul>
            )}
            {warnings.length > 0 && (
                <ul aria-label="Warnings" className="mt-2 max-h-48 space-y-1 overflow-y-auto">
                    {warnings.map((w, i) => <li key={`w${i}`}>Row {w.row}: {w.message}</li>)}
                </ul>
            )}
        </Callout>
    );
}
