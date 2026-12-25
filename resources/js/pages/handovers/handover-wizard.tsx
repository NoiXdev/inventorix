import { useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Button, Label, Stepper, type StepperStep } from '@noix-dev/brix-react';
import { TextField } from '@/components/form/text-field';
import { TextareaField } from '@/components/form/textarea-field';
import { SelectField } from '@/components/form/select-field';
import { FormError } from '@/components/form/form-error';
import { FormPage, FormSection, saveBarState } from '@/components/page/form-page';
import type { BreadcrumbItem } from '@/types';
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

export interface HandoverWizardPageProps extends HandoverWizardProps {
    title: string;
    breadcrumbs: BreadcrumbItem[];
    eyebrow: { label: string; href: string };
    cancelHref: string;
}

const STEP_OF_FIELD: Record<string, number> = {
    type: 1, asset_ids: 1, recipient_kind: 2, recipient_user_id: 2, recipient_name: 2, recipient_email: 2,
    accessories: 3, condition_notes: 3, terms_text: 3, signature_png: 4,
};

export function HandoverWizard({
    typeOptions, recipientKindOptions, userOptions, assetOptions, defaultTerms, title, breadcrumbs, eyebrow, cancelHref,
}: HandoverWizardPageProps) {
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

    const canNext =
        (step === 1 && form.data.type !== '' && form.data.asset_ids.length > 0) ||
        (step === 2 && form.data.recipient_name !== '' && (!isInternal || form.data.recipient_user_id !== '')) ||
        step === 3;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        // Enter in a field on steps 1-3 only moves on, and only when the step is complete; it never posts.
        if (step < 4) {
            if (canNext) setStep(step + 1);
            return;
        }
        form.post('/app/handovers', {
            onError: (errors) => {
                const first = Object.keys(errors)[0];
                if (first && STEP_OF_FIELD[first]) setStep(STEP_OF_FIELD[first]);
            },
        });
    };

    const hasErrors = Object.keys(form.errors).length > 0;

    return (
        <FormPage
            title={title} breadcrumbs={breadcrumbs} eyebrow={eyebrow} cancelHref={cancelHref} onSubmit={submit}
            state={saveBarState({ processing: form.processing, isDirty: false, hasErrors })}
            error={hasErrors ? t('common.form_has_errors') : undefined}
            action={{
                label: step < 4 ? t('common.next') : t('handover.page.create'),
                disabled: step < 4 ? !canNext : form.data.signature_png === '',
                before: (
                    <Button type="button" variant="ghost" onClick={() => setStep((s) => Math.max(1, s - 1))} disabled={step === 1}>{t('common.back')}</Button>
                ),
            }}
        >
            <div className="px-4 pb-4">
                <Stepper layout="horizontal" label={t('handover.page.steps')}
                    steps={STEPS.map((label, i): StepperStep => ({
                        id: label, label, state: i + 1 < step ? 'done' : i + 1 === step ? 'current' : 'upcoming',
                    }))}
                    onStepSelect={(index) => setStep(index + 1)} />
            </div>

            {step === 1 && (
                <FormSection title={t('handover.page.step.type')}>
                    <SelectField id="type" label={t('common.type')} required options={typeOptions.map((o) => ({ value: o.value, label: o.label }))}
                        value={form.data.type} onChange={setType} error={form.errors.type} />
                    <div className="space-y-1 md:col-span-2">
                        <Label>{t('common.assets')}</Label>
                        <AssetPicker options={eligibleAssets} selected={form.data.asset_ids} onChange={(ids) => form.setData('asset_ids', ids)} />
                        <FormError message={form.errors.asset_ids} />
                    </div>
                </FormSection>
            )}

            {step === 2 && (
                <FormSection title={t('common.recipient')}>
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
                </FormSection>
            )}

            {step === 3 && (
                <FormSection title={t('handover.page.step.details')}>
                    <div className="md:col-span-2">
                        <TextareaField id="accessories" label={t('handover.form.accessories')} rows={3} value={form.data.accessories}
                            onChange={(v) => form.setData('accessories', v)} error={form.errors.accessories} />
                    </div>
                    <div className="md:col-span-2">
                        <TextareaField id="condition_notes" label={t('handover.form.condition_notes')} rows={3} value={form.data.condition_notes}
                            onChange={(v) => form.setData('condition_notes', v)} error={form.errors.condition_notes} />
                    </div>
                    <div className="md:col-span-2">
                        <TextareaField id="terms_text" label={t('handover.page.terms')} rows={6} value={form.data.terms_text}
                            onChange={(v) => form.setData('terms_text', v)} error={form.errors.terms_text} />
                    </div>
                </FormSection>
            )}

            {step === 4 && (
                <FormSection title={t('handover.page.step.review')}>
                    <div className="rounded-md border p-3 text-sm text-muted-foreground md:col-span-2">
                        <div><strong className="text-foreground">{selectedType?.label}</strong> {t('handover.page.to')} <strong className="text-foreground">{form.data.recipient_name || '—'}</strong></div>
                        <div>{tc('handover.page.asset_count', form.data.asset_ids.length)}</div>
                        {selectedType?.assignsOwner && (
                            <div className="mt-1 text-xs text-muted-foreground">{t('handover.page.will_assign')}</div>
                        )}
                    </div>
                    <div className="space-y-1 md:col-span-2">
                        <Label>{t('common.signature')}</Label>
                        <SignaturePad value={form.data.signature_png} onChange={(b64) => form.setData('signature_png', b64)} />
                        <FormError message={form.errors.signature_png} />
                    </div>
                </FormSection>
            )}
        </FormPage>
    );
}
