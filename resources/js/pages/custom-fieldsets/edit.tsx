import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import { CustomFieldsetForm, type AvailableField, type CustomFieldsetInitial } from './custom-fieldset-form';

export default function EditCustomFieldset({ customFieldset, availableFields }: { customFieldset: CustomFieldsetInitial; availableFields: AvailableField[] }) {
    const eyebrow = useRecordEyebrow(customFieldset.name);
    return (
        <CustomFieldsetForm
            title={t('fieldsets.edit_title')}
            breadcrumbs={[{ label: t('nav.item.fieldsets'), href: '/app/custom-fieldsets' }, { label: customFieldset.name }]}
            eyebrow={eyebrow}
            cancelHref="/app/custom-fieldsets"
            initial={customFieldset}
            availableFields={availableFields}
            submitUrl={`/app/custom-fieldsets/${customFieldset.id}`}
            method="put"
        />
    );
}
