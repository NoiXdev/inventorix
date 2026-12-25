import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import { CustomFieldForm, type CustomFieldInitial, type CustomFieldOptions } from './custom-field-form';

export default function EditCustomField({ customField, ...options }: CustomFieldOptions & { customField: CustomFieldInitial }) {
    const eyebrow = useRecordEyebrow(customField.name);
    return (
        <CustomFieldForm
            {...options}
            title={t('custom_fields.edit_title')}
            breadcrumbs={[{ label: t('nav.item.custom_fields'), href: '/app/custom-fields' }, { label: customField.name }]}
            eyebrow={eyebrow}
            cancelHref="/app/custom-fields"
            initial={customField}
            submitUrl={`/app/custom-fields/${customField.id}`}
            method="put"
        />
    );
}
