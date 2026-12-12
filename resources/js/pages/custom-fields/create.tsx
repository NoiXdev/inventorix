import AppLayout from '@/layouts/app-layout';
import { CustomFieldForm, type CustomFieldOptions } from './custom-field-form';

export default function CreateCustomField(options: CustomFieldOptions) {
    return (
        <AppLayout title="New custom field" breadcrumbs={[{ label: 'Custom fields', href: '/app/custom-fields' }, { label: 'New' }]}>
            <CustomFieldForm {...options} submitUrl="/app/custom-fields" method="post" />
        </AppLayout>
    );
}
