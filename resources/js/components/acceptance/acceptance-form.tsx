import { useForm } from '@inertiajs/react';
import { useId } from 'react';
import { Button, Callout, Label } from '@noix-dev/brix-react';
import { FormError } from '@/components/form/form-error';
import { TextareaField } from '@/components/form/textarea-field';
import { SignaturePad } from '@/components/handover/signature-pad';
import { t } from '@/lib/i18n';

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
    /** The item's heading level: `h1` if the form is the whole page, `h2` under a page head. */
    headingAs?: 'h1' | 'h2';
}

function answeredText(a: AcceptanceData): string {
    const date = a.answered_at;
    if (a.status === 'accepted') return date ? t('acceptance.form.accepted_on', { date }) : t('acceptance.form.accepted');
    return date ? t('acceptance.form.declined_on', { date }) : t('acceptance.form.declined');
}

/** Page-card body shared by the signed-link page and the in-app page: terms, signature, note, accept or decline. */
export function AcceptanceForm({ acceptance, submitUrl, headingAs = 'h2' }: Props) {
    const signatureLabel = useId();
    const Heading = headingAs;
    const Subheading = headingAs === 'h1' ? 'h2' : 'h3';
    const form = useForm({ decision: '', signature_png: '', note: '' });
    const answer = (decision: 'accept' | 'decline') => {
        form.transform((d) => ({ ...d, decision, signature_png: d.signature_png.replace(/^data:image\/png;base64,/, '') }));
        form.post(submitUrl, { preserveScroll: true });
    };

    return (
        <>
            <div className="px-4 pt-4">
                <Heading className="text-base font-semibold">{acceptance.item_name}</Heading>
                <p className="text-muted-foreground mt-1 text-sm">
                    {acceptance.user_name ? t('acceptance.form.intro_for', { user: acceptance.user_name }) : t('acceptance.form.intro')}
                </p>
            </div>
            <div className="space-y-5 p-4">
                {acceptance.status !== 'pending' ? (
                    <Callout role="status" tone={acceptance.status === 'accepted' ? 'success' : 'danger'}>
                        {answeredText(acceptance)}
                    </Callout>
                ) : (
                    <>
                        {acceptance.eula_text && (
                            <div className="space-y-2">
                                <Subheading className="text-sm font-medium">{t('acceptance.form.terms')}</Subheading>
                                <div className="max-h-72 overflow-y-auto whitespace-pre-line break-words rounded-md border border-border bg-muted/40 p-3 text-sm">{acceptance.eula_text}</div>
                            </div>
                        )}
                        {/* A canvas is not labelable, so the label names the group around the pad. */}
                        <div role="group" aria-labelledby={signatureLabel} className="space-y-2">
                            <Label id={signatureLabel}>{t('acceptance.form.signature')}</Label>
                            <SignaturePad value={form.data.signature_png} onChange={(v) => form.setData('signature_png', v)} />
                            <FormError message={form.errors.signature_png} />
                        </div>
                        <TextareaField id="note" label={t('acceptance.form.note')} value={form.data.note} onChange={(v) => form.setData('note', v)} error={form.errors.note} />
                        <FormError message={form.errors.decision} />
                        <div className="flex flex-wrap gap-2">
                            <Button onClick={() => answer('accept')} disabled={form.processing}>
                                {acceptance.eula_text ? t('acceptance.form.accept_with_terms') : t('acceptance.form.accept')}
                            </Button>
                            <Button variant="outline" onClick={() => answer('decline')} disabled={form.processing}>{t('acceptance.form.decline')}</Button>
                        </div>
                    </>
                )}
            </div>
        </>
    );
}
