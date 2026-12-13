import { useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Badge, Button, Dialog } from '@noix-dev/brix-react';
import { FileField } from '@/components/form/file-field';

export interface ImportColumn {
    name: string;
    required: boolean;
    help: string;
}

interface Props {
    /** The area slug, e.g. "assets": posts to /app/<area>/import. */
    area: string;
    /** What is imported, for the title ("Import assets"). */
    label: string;
    columns: ImportColumn[];
    /** `import` plus the area's create permission; without it nothing is drawn. */
    canImport: boolean;
}

/** The "Import" button and dialog of an index page. The result is shown by AppLayout after the redirect. */
export function ImportDialog({ area, label, columns, canImport }: Props) {
    const [open, setOpen] = useState(false);
    const form = useForm<{ file: File | null }>({ file: null });

    if (!canImport) return null;

    const descriptionId = `${area}-import-description`;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(`/app/${area}/import`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => { setOpen(false); form.reset(); },
        });
    };

    return (
        <>
            <Button variant="outline" onClick={() => setOpen(true)}>Import</Button>
            <Dialog open={open} onOpenChange={setOpen} title={`Import ${label}`} aria-describedby={descriptionId}>
                <form onSubmit={submit} className="space-y-4">
                    <p id={descriptionId} className="text-sm text-muted-foreground">
                        Upload an Excel (.xlsx) or CSV file, at most 2000 rows. The first row names the columns, in any
                        order; unknown columns are ignored. Rows that fail are listed, the others are imported.
                    </p>
                    {area !== 'locations' && (
                        <p className="text-sm text-muted-foreground">
                            Import locations first — other imports create unknown locations at the top level.
                        </p>
                    )}
                    <Button variant="link" asChild className="px-0">
                        <a href={`/app/${area}/import/template`}>Download template</a>
                    </Button>
                    {columns.length > 0 && (
                        <ul className="max-h-56 space-y-1 overflow-y-auto text-sm" aria-label="Columns">
                            {columns.map((c) => (
                                <li key={c.name} className="flex flex-wrap items-baseline gap-x-2">
                                    <code className="font-mono">{c.name}</code>
                                    {c.required && <Badge tone="warning">required</Badge>}
                                    {c.help && <span className="text-muted-foreground">{c.help}</span>}
                                </li>
                            ))}
                        </ul>
                    )}
                    <FileField id={`${area}_import_file`} label="File" accept=".xlsx,.csv" hint="Excel (.xlsx) or CSV"
                        value={form.data.file} onChange={(file) => form.setData('file', file)} error={form.errors.file} />
                    <div className="flex justify-end gap-2 pt-2">
                        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
                        <Button type="submit" loading={form.processing} disabled={!form.data.file}>Import</Button>
                    </div>
                </form>
            </Dialog>
        </>
    );
}
