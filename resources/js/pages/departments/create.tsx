import AppLayout from '@/layouts/app-layout';
import { t } from '@/lib/i18n';
import { DepartmentForm, type Option } from './department-form';

export default function CreateDepartment({ managerOptions, locationOptions }: { managerOptions: Option[]; locationOptions: Option[] }) {
    return (
        <AppLayout title={t('departments.new')} breadcrumbs={[{ label: t('nav.item.departments'), href: '/app/departments' }, { label: t('common.new') }]}>
            <DepartmentForm managerOptions={managerOptions} locationOptions={locationOptions} submitUrl="/app/departments" method="post" />
        </AppLayout>
    );
}
