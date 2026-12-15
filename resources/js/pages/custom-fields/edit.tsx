import AppLayout from '@/layouts/app-layout';
import { t } from '@/lib/i18n';
import { CustomFieldForm, type CustomFieldInitial, type CustomFieldOptions } from './custom-field-form';

export default function EditCustomField({ customField, ...options }: CustomFieldOptions & { customField: CustomFieldInitial }) {
    return (
        <AppLayout title={t('custom_fields.edit_title')} breadcrumbs={[{ label: t('nav.item.custom_fields'), href: '/app/custom-fields' }, { label: customField.name }]}>
            <CustomFieldForm {...options} initial={customField} submitUrl={`/app/custom-fields/${customField.id}`} method="put" />
        </AppLayout>
    );
}
