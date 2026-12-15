import AppLayout from '@/layouts/app-layout';
import { t } from '@/lib/i18n';
import { CustomFieldsetForm, type AvailableField, type SelectedField } from './custom-fieldset-form';

export default function CreateCustomFieldset({ availableFields, initialFields }: { availableFields: AvailableField[]; initialFields: SelectedField[] }) {
    return (
        <AppLayout title={t('fieldsets.new')} breadcrumbs={[{ label: t('nav.item.fieldsets'), href: '/app/custom-fieldsets' }, { label: t('common.new') }]}>
            <CustomFieldsetForm availableFields={availableFields} initialFields={initialFields} submitUrl="/app/custom-fieldsets" method="post" />
        </AppLayout>
    );
}
