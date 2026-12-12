import AppLayout from '@/layouts/app-layout';
import { DepartmentForm, type Option } from './department-form';

export default function CreateDepartment({ managerOptions, locationOptions }: { managerOptions: Option[]; locationOptions: Option[] }) {
    return (
        <AppLayout title="New department" breadcrumbs={[{ label: 'Departments', href: '/app/departments' }, { label: 'New' }]}>
            <DepartmentForm managerOptions={managerOptions} locationOptions={locationOptions} submitUrl="/app/departments" method="post" />
        </AppLayout>
    );
}
