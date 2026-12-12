import { useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Button, Dialog } from '@noix-dev/brix-react';
import { FileField } from '@/components/form/file-field';

export function AssetImportDialog() {
    const [open, setOpen] = useState(false);
    const form = useForm<{ file: File | null }>({ file: null });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/app/assets/import', { forceFormData: true, onSuccess: () => { setOpen(false); form.reset(); } });
    };

    return (
        <>
            <Button variant="outline" onClick={() => setOpen(true)}>Import</Button>
            <Dialog open={open} onOpenChange={setOpen} title="Import assets" aria-describedby="asset-import-description">
                <form onSubmit={submit} className="space-y-4">
                    <p id="asset-import-description" className="text-sm text-muted-foreground">
                        CSV with columns: id, name, asset_tag, status, category, manufacturer, model, serial, location,
                        assigned_user, purchase_date, purchase_cost, supplier, order_number, warranty_months, notes, tags.
                        Use Export as a template; files exported before these columns still import. To create new assets,
                        leave the `id` column empty — rows with an `id` that already exists are reported as errors.
                    </p>
                    <FileField id="import_file" label="File" accept=".csv,.txt" hint="CSV or TXT"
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
