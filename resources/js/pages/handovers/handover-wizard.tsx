import { useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Button, Label, Stepper, type StepperStep } from '@noix-dev/brix-react';
import { TextField } from '@/components/form/text-field';
import { TextareaField } from '@/components/form/textarea-field';
import { SelectField } from '@/components/form/select-field';
import { FormError } from '@/components/form/form-error';
import { FormCard, FormCardContent, FormCardHeader } from '@/components/form/form-card';
import { SignaturePad } from '@/components/handover/signature-pad';
import { AssetPicker, type AssetOption } from './asset-picker';
import { t, tc } from '@/lib/i18n';

type Option = { value: string; label: string };
type TypeOption = { value: string; label: string; allowedStatusIds: string[]; assignsOwner: boolean };
type UserOption = { value: string; label: string; email: string | null };

export interface HandoverWizardProps {
    typeOptions: TypeOption[]; recipientKindOptions: Option[]; userOptions: UserOption[];
    assetOptions: AssetOption[]; defaultTerms: string;
}

const STEP_OF_FIELD: Record<string, number> = {
    type: 1, asset_ids: 1, recipient_kind: 2, recipient_user_id: 2, recipient_name: 2, recipient_email: 2,
    accessories: 3, condition_notes: 3, terms_text: 3, signature_png: 4,
};

export function HandoverWizard({ typeOptions, recipientKindOptions, userOptions, assetOptions, defaultTerms }: HandoverWizardProps) {
    const [step, setStep] = useState(1);
    const STEPS = [t('handover.page.step.type'), t('common.recipient'), t('handover.page.step.details'), t('handover.page.step.review')];
    const form = useForm({
        type: typeOptions[0]?.value ?? '', asset_ids: [] as string[],
        recipient_kind: recipientKindOptions[0]?.value ?? '', recipient_user_id: '',
        recipient_name: '', recipient_email: '', accessories: '', condition_notes: '',
        terms_text: defaultTerms, signature_png: '',
    });

    const selectedType = typeOptions.find((t) => t.value === form.data.type);
    const eligibleAssets = assetOptions.filter((a) => selectedType?.allowedStatusIds.includes(a.status_id ?? ''));
    const isInternal = form.data.recipient_kind === 'internal';

    const setType = (v: string) => {
        const t = typeOptions.find((o) => o.value === v);
        // drop now-ineligible picks
        const stillOk = form.data.asset_ids.filter((id) => {
            const a = assetOptions.find((o) => o.value === id);
            return a && t?.allowedStatusIds.includes(a.status_id ?? '');
        });
        form.setData((d) => ({ ...d, type: v, asset_ids: stillOk }));
    };

    const pickUser = (v: string) => {
        const u = userOptions.find((o) => o.value === v);
        form.setData((d) => ({ ...d, recipient_user_id: v, recipient_name: u?.label ?? d.recipient_name, recipient_email: u?.email ?? d.recipient_email }));
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/app/handovers', {
            onError: (errors) => {
                const first = Object.keys(errors)[0];
                if (first && STEP_OF_FIELD[first]) setStep(STEP_OF_FIELD[first]);
            },
        });
    };

    const canNext =
        (step === 1 && form.data.type !== '' && form.data.asset_ids.length > 0) ||
        (step === 2 && form.data.recipient_name !== '' && (!isInternal || form.data.recipient_user_id !== '')) ||
        step === 3;

    return (
        <form onSubmit={submit} className="space-y-6">
            <Stepper layout="horizontal" label={t('handover.page.steps')}
                steps={STEPS.map((label, i): StepperStep => ({
                    id: label, label, state: i + 1 < step ? 'done' : i + 1 === step ? 'current' : 'upcoming',
                }))}
                onStepSelect={(index) => setStep(index + 1)} />

            {step === 1 && (
                <FormCard>
                    <FormCardHeader title={t('handover.page.step.type')} />
                    <FormCardContent>
                        <SelectField id="type" label={t('common.type')} required options={typeOptions.map((t) => ({ value: t.value, label: t.label }))}
                            value={form.data.type} onChange={setType} error={form.errors.type} />
                        <div className="space-y-1">
                            <Label>{t('common.assets')}</Label>
                            <AssetPicker options={eligibleAssets} selected={form.data.asset_ids} onChange={(ids) => form.setData('asset_ids', ids)} />
                            <FormError message={form.errors.asset_ids} />
                        </div>
                    </FormCardContent>
                </FormCard>
            )}

            {step === 2 && (
                <FormCard>
                    <FormCardHeader title={t('common.recipient')} />
                    <FormCardContent className="md:grid-cols-2">
                        <SelectField id="recipient_kind" label={t('handover.page.recipient_kind')} required options={recipientKindOptions}
                            value={form.data.recipient_kind} onChange={(v) => form.setData('recipient_kind', v)} error={form.errors.recipient_kind} />
                        {isInternal && (
                            <SelectField id="recipient_user_id" label={t('common.user')} required options={userOptions.map((u) => ({ value: u.value, label: u.label }))}
                                value={form.data.recipient_user_id} onChange={pickUser} error={form.errors.recipient_user_id} />
                        )}
                        <TextField id="recipient_name" label={t('handover.page.recipient_name')} required
                            value={form.data.recipient_name} onChange={(v) => form.setData('recipient_name', v)} error={form.errors.recipient_name} />
                        <TextField id="recipient_email" label={t('handover.page.recipient_email')}
                            value={form.data.recipient_email} onChange={(v) => form.setData('recipient_email', v)} error={form.errors.recipient_email} />
                    </FormCardContent>
                </FormCard>
            )}

            {step === 3 && (
                <FormCard>
                    <FormCardHeader title={t('handover.page.step.details')} />
                    <FormCardContent>
                        <TextareaField id="accessories" label={t('handover.form.accessories')} rows={3} value={form.data.accessories}
                            onChange={(v) => form.setData('accessories', v)} error={form.errors.accessories} />
                        <TextareaField id="condition_notes" label={t('handover.form.condition_notes')} rows={3} value={form.data.condition_notes}
                            onChange={(v) => form.setData('condition_notes', v)} error={form.errors.condition_notes} />
                        <TextareaField id="terms_text" label={t('handover.page.terms')} rows={6} value={form.data.terms_text}
                            onChange={(v) => form.setData('terms_text', v)} error={form.errors.terms_text} />
                    </FormCardContent>
                </FormCard>
            )}

            {step === 4 && (
                <FormCard>
                    <FormCardHeader title={t('handover.page.step.review')} />
                    <FormCardContent>
                        <div className="rounded-md border p-3 text-sm text-muted-foreground">
                            <div><strong className="text-foreground">{selectedType?.label}</strong> {t('handover.page.to')} <strong className="text-foreground">{form.data.recipient_name || '—'}</strong></div>
                            <div>{tc('handover.page.asset_count', form.data.asset_ids.length)}</div>
                            {selectedType?.assignsOwner && (
                                <div className="mt-1 text-xs text-muted-foreground">{t('handover.page.will_assign')}</div>
                            )}
                        </div>
                        <div className="space-y-1">
                            <Label>{t('common.signature')}</Label>
                            <SignaturePad value={form.data.signature_png} onChange={(b64) => form.setData('signature_png', b64)} />
                            <FormError message={form.errors.signature_png} />
                        </div>
                    </FormCardContent>
                </FormCard>
            )}

            <div className="flex justify-between">
                <Button type="button" variant="ghost" onClick={() => setStep((s) => Math.max(1, s - 1))} disabled={step === 1}>{t('common.back')}</Button>
                {step < 4
                    ? <Button type="button" onClick={() => setStep((s) => s + 1)} disabled={!canNext}>{t('common.next')}</Button>
                    : <Button type="submit" loading={form.processing} disabled={form.data.signature_png === ''}>{t('handover.page.create')}</Button>}
            </div>
        </form>
    );
}
