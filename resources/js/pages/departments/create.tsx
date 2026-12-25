import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import { DepartmentForm, type Option } from './department-form';

export default function CreateDepartment({ managerOptions, locationOptions }: { managerOptions: Option[]; locationOptions: Option[] }) {
    const eyebrow = useRecordEyebrow();
    return (
        <DepartmentForm
            title={t('departments.new')}
            breadcrumbs={[{ label: t('nav.item.departments'), href: '/app/departments' }, { label: t('common.new') }]}
            eyebrow={eyebrow}
            cancelHref="/app/departments"
            managerOptions={managerOptions}
            locationOptions={locationOptions}
            submitUrl="/app/departments"
            method="post"
        />
    );
}
