import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import { CustomFieldForm, type CustomFieldOptions } from './custom-field-form';

export default function CreateCustomField(options: CustomFieldOptions) {
    const eyebrow = useRecordEyebrow();
    return (
        <CustomFieldForm
            {...options}
            title={t('custom_fields.new')}
            breadcrumbs={[{ label: t('nav.item.custom_fields'), href: '/app/custom-fields' }, { label: t('common.new') }]}
            eyebrow={eyebrow}
            cancelHref="/app/custom-fields"
            submitUrl="/app/custom-fields"
            method="post"
        />
    );
}
