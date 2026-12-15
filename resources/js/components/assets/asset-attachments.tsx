import { router, useForm } from '@inertiajs/react';
import { ExternalLink, Trash2 } from 'lucide-react';
import { Badge, Button, Card, CardContent, EmptyState, FileUpload, FormField, type StoredFile } from '@noix-dev/brix-react';
import { TextField } from '@/components/form/text-field';
import { TextareaField } from '@/components/form/textarea-field';
import { SelectField } from '@/components/form/select-field';
import { useCan } from '@/hooks/use-can';
import { useConfirm } from '@/hooks/use-confirm';
import { t } from '@/lib/i18n';

export interface AttachmentItem {
    id: string; type: string; category_label: string | null; title: string | null;
    note: string | null;
    original_name: string; size: number; size_label: string;
    uploaded_by_name: string | null; created_at: string | null; url: string;
}
interface Props { assetId: string; attachments: AttachmentItem[]; categoryOptions: { value: string; label: string }[]; }

export function AssetAttachments({ assetId, attachments, categoryOptions }: Props) {
    const canManage = useCan()('assets.files');
    const ask = useConfirm();
    const form = useForm<{ files: File[]; title: string; category: string; note: string }>({
        files: [], title: '', category: '', note: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(`/app/assets/${assetId}/attachments`, {
            forceFormData: true,
            onSuccess: () => form.reset(),
        });
    };

    const remove = async (id: string) => {
        if (await ask({ title: t('assets.attachments.delete_title'), confirmLabel: t('common.delete'), destructive: true })) {
            router.delete(`/app/assets/${assetId}/attachments/${id}`);
        }
    };

    // One readout row per picked file, in order; a removal finds its file by this row's identity.
    const picked: StoredFile[] = form.data.files.map((f) => ({ name: f.name, size: f.size, type: f.type }));

    // Errors of the file list itself (files) and of single files (files.N), shown together.
    const filesError = Object.entries(form.errors)
        .filter(([k]) => k === 'files' || k.startsWith('files.'))
        .map(([, message]) => message)
        .join(' ') || undefined;

    const images = attachments.filter((a) => a.type === 'image');
    const others = attachments.filter((a) => a.type !== 'image');

    return (
        <div className="space-y-6">
            {canManage && <Card>
                <CardContent>
                    <form onSubmit={submit} className="space-y-4">
                        <FormField id="files" label={t('assets.attachments.files')} error={filesError}>
                            {(field) => (
                                <FileUpload {...field.attrs} multiple
                                    files={picked}
                                    onSelect={(file) => form.setData((d) => ({ ...d, files: [...d.files, file] }))}
                                    onRemove={(gone) => {
                                        // By the row's own entry, so a second file of the same name and size stays.
                                        const index = picked.indexOf(gone);
                                        if (index >= 0) form.setData((d) => ({ ...d, files: d.files.filter((_, i) => i !== index) }));
                                    }} />
                            )}
                        </FormField>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <TextField id="att_title" label={t('common.title')} value={form.data.title}
                                onChange={(v) => form.setData('title', v)} error={form.errors.title} />
                            <SelectField id="att_category" label={t('common.category')} nullable options={categoryOptions}
                                value={form.data.category} onChange={(v) => form.setData('category', v)} error={form.errors.category} />
                        </div>
                        <TextareaField id="att_note" label={t('common.note')} rows={3} value={form.data.note}
                            onChange={(v) => form.setData('note', v)} error={form.errors.note} />
                        <Button type="submit" loading={form.processing} disabled={form.data.files.length === 0}>{t('common.upload')}</Button>
                    </form>
                </CardContent>
            </Card>}

            {attachments.length === 0 ? (
                <EmptyState size="block" title={t('assets.attachments.empty_title')} description={t('assets.attachments.empty_desc')} />
            ) : (
                <div className="space-y-6">
                    {images.length > 0 && (
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                            {images.map((a) => (
                                <div key={a.id} className="group relative">
                                    <a href={a.url} target="_blank" rel="noreferrer">
                                        <img src={a.url} alt={a.title ?? a.original_name} className="h-28 w-full rounded object-cover" />
                                    </a>
                                    <div className="mt-1 truncate text-xs text-muted-foreground">{a.title ?? a.original_name}</div>
                                    {a.note && <div className="truncate text-xs text-muted-foreground italic">{a.note}</div>}
                                    {canManage && (
                                        <Button variant="ghost" size="icon" className="absolute right-1 top-1 bg-background/80"
                                            onClick={() => void remove(a.id)} aria-label={t('assets.delete_name', { name: a.original_name })} tooltip>
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                    {others.length > 0 && (
                        <div className="rounded-md border divide-y">
                            {others.map((a) => (
                                <div key={a.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                                    <Badge>{a.type}</Badge>
                                    {a.category_label && <Badge hue="teal">{a.category_label}</Badge>}
                                    <div className="min-w-0 flex-1">
                                        <div className="truncate font-medium">{a.title ?? a.original_name}</div>
                                        <div className="truncate text-xs text-muted-foreground">
                                            <span>{a.original_name}</span> · {a.size_label} · {a.uploaded_by_name ?? '—'} · {a.created_at ?? ''}
                                        </div>
                                        {a.note && <div className="truncate text-xs text-muted-foreground">{a.note}</div>}
                                    </div>
                                    <a href={a.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm hover:underline">
                                        <ExternalLink className="h-4 w-4" /> {t('common.open')}
                                    </a>
                                    {canManage && (
                                        <Button variant="ghost" size="icon" onClick={() => void remove(a.id)} aria-label={t('assets.delete_name', { name: a.original_name })} tooltip>
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
