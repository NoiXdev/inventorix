import AppLayout from '@/layouts/app-layout';
import { t } from '@/lib/i18n';
import { UserForm, type GroupOption, type Option } from './user-form';
import type { CatalogueSection } from '@/components/permissions/permission-matrix';

interface Props { groupOptions: GroupOption[]; catalogue: CatalogueSection[]; canAssign: boolean; canAssignPrivileged: boolean; departmentOptions: Option[]; locationOptions: Option[]; managerOptions: Option[]; defaultLocale?: 'de' | 'en' }

export default function CreateUser({ groupOptions, catalogue, canAssign, canAssignPrivileged, departmentOptions, locationOptions, managerOptions, defaultLocale }: Props) {
    return (
        <AppLayout title={t('users.new')} breadcrumbs={[{ label: t('nav.item.users'), href: '/app/users' }, { label: t('common.new') }]}
            description={t('users.create_description')}>
            <UserForm submitUrl="/app/users" method="post" groupOptions={groupOptions} catalogue={catalogue} canAssign={canAssign} canAssignPrivileged={canAssignPrivileged}
                departmentOptions={departmentOptions} locationOptions={locationOptions} managerOptions={managerOptions} defaultLocale={defaultLocale} />
        </AppLayout>
    );
}
