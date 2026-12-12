import { useForm } from '@inertiajs/react';
import { useId } from 'react';
import { Button, Callout, CardContent, CardDescription, CardHeader, CardTitle, Label } from '@noix-dev/brix-react';
import { FormError } from '@/components/form/form-error';
import { TextareaField } from '@/components/form/textarea-field';
import { SignaturePad } from '@/components/handover/signature-pad';

export interface AcceptanceData {
    item_name: string;
    user_name: string | null;
    eula_text: string | null;
    status: 'pending' | 'accepted' | 'declined';
    answered_at: string | null;
}

interface Props {
    acceptance: AcceptanceData;
    /** URL the answer is posted to. */
    submitUrl: string;
    /** The item's heading level: `h1` where the card is the whole page, `h2` under a page header. */
    headingAs?: 'h1' | 'h2';
}

/** Card body shared by the signed-link page and the in-app page: terms, signature, note, accept or decline. */
export function AcceptanceForm({ acceptance, submitUrl, headingAs = 'h2' }: Props) {
    const signatureLabel = useId();
    const Subheading = headingAs === 'h1' ? 'h2' : 'h3';
    const form = useForm({ decision: '', signature_png: '', note: '' });
    const answer = (decision: 'accept' | 'decline') => {
        form.transform((d) => ({ ...d, decision, signature_png: d.signature_png.replace(/^data:image\/png;base64,/, '') }));
        form.post(submitUrl, { preserveScroll: true });
    };

    return (
        <>
            <CardHeader>
                <CardTitle as={headingAs}>{acceptance.item_name}</CardTitle>
                <CardDescription>
                    {acceptance.user_name ? `For ${acceptance.user_name}. ` : ''}Please confirm that you received this item, or decline it.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
                {acceptance.status !== 'pending' ? (
                    <Callout role="status" tone={acceptance.status === 'accepted' ? 'success' : 'danger'}>
                        {acceptance.status === 'accepted' ? 'Accepted' : 'Declined'}
                        {acceptance.answered_at ? ` on ${acceptance.answered_at}` : ''}. Thank you, nothing else to do.
                    </Callout>
                ) : (
                    <>
                        {acceptance.eula_text && (
                            <div className="space-y-2">
                                <Subheading className="text-sm font-medium">Terms of use</Subheading>
                                <div className="max-h-72 overflow-y-auto whitespace-pre-line break-words rounded-md border border-border bg-muted/40 p-3 text-sm">{acceptance.eula_text}</div>
                            </div>
                        )}
                        {/* A canvas is not labelable, so the label names the group around the pad. */}
                        <div role="group" aria-labelledby={signatureLabel} className="space-y-2">
                            <Label id={signatureLabel}>Signature (optional)</Label>
                            <SignaturePad value={form.data.signature_png} onChange={(v) => form.setData('signature_png', v)} />
                            <FormError message={form.errors.signature_png} />
                        </div>
                        <TextareaField id="note" label="Note (optional)" value={form.data.note} onChange={(v) => form.setData('note', v)} error={form.errors.note} />
                        <FormError message={form.errors.decision} />
                        <div className="flex flex-wrap gap-2">
                            <Button onClick={() => answer('accept')} disabled={form.processing}>
                                {acceptance.eula_text ? 'I accept the item and the terms' : 'I accept the item'}
                            </Button>
                            <Button variant="outline" onClick={() => answer('decline')} disabled={form.processing}>Decline</Button>
                        </div>
                    </>
                )}
            </CardContent>
        </>
    );
}
