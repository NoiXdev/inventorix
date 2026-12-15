import AppLayout from '@/layouts/app-layout';
import { t } from '@/lib/i18n';
import { CustomFieldForm, type CustomFieldOptions } from './custom-field-form';

export default function CreateCustomField(options: CustomFieldOptions) {
    return (
        <AppLayout title={t('custom_fields.new')} breadcrumbs={[{ label: t('nav.item.custom_fields'), href: '/app/custom-fields' }, { label: t('common.new') }]}>
            <CustomFieldForm {...options} submitUrl="/app/custom-fields" method="post" />
        </AppLayout>
    );
}
