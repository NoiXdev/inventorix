import AppLayout from '@/layouts/app-layout';
import { UserForm, type GroupOption, type Option } from './user-form';
import type { CatalogueSection } from '@/components/permissions/permission-matrix';

interface Props { groupOptions: GroupOption[]; catalogue: CatalogueSection[]; canAssign: boolean; canAssignPrivileged: boolean; departmentOptions: Option[]; locationOptions: Option[]; managerOptions: Option[]; defaultLocale?: 'de' | 'en' }

export default function CreateUser({ groupOptions, catalogue, canAssign, canAssignPrivileged, departmentOptions, locationOptions, managerOptions, defaultLocale }: Props) {
    return (
        <AppLayout title="New user" breadcrumbs={[{ label: 'Users', href: '/app/users' }, { label: 'New' }]}
            description="If login is enabled, the user receives an email to set their own password.">
            <UserForm submitUrl="/app/users" method="post" groupOptions={groupOptions} catalogue={catalogue} canAssign={canAssign} canAssignPrivileged={canAssignPrivileged}
                departmentOptions={departmentOptions} locationOptions={locationOptions} managerOptions={managerOptions} defaultLocale={defaultLocale} />
        </AppLayout>
    );
}
