import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import { DepartmentForm, type DepartmentInitial, type Option } from './department-form';

export default function EditDepartment({ department, managerOptions, locationOptions }: { department: DepartmentInitial; managerOptions: Option[]; locationOptions: Option[] }) {
    const eyebrow = useRecordEyebrow(department.name);
    return (
        <DepartmentForm
            title={t('departments.edit_title')}
            breadcrumbs={[{ label: t('nav.item.departments'), href: '/app/departments' }, { label: department.name }]}
            eyebrow={eyebrow}
            cancelHref="/app/departments"
            initial={department}
            managerOptions={managerOptions}
            locationOptions={locationOptions}
            submitUrl={`/app/departments/${department.id}`}
            method="put"
        />
    );
}
