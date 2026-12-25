import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import { CustomFieldsetForm, type AvailableField, type SelectedField } from './custom-fieldset-form';

export default function CreateCustomFieldset({ availableFields, initialFields }: { availableFields: AvailableField[]; initialFields: SelectedField[] }) {
    const eyebrow = useRecordEyebrow();
    return (
        <CustomFieldsetForm
            title={t('fieldsets.new')}
            breadcrumbs={[{ label: t('nav.item.fieldsets'), href: '/app/custom-fieldsets' }, { label: t('common.new') }]}
            eyebrow={eyebrow}
            cancelHref="/app/custom-fieldsets"
            availableFields={availableFields}
            initialFields={initialFields}
            submitUrl="/app/custom-fieldsets"
            method="post"
        />
    );
}
