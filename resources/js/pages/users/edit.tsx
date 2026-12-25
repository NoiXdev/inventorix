import type { ComponentProps } from 'react';
import { t } from '@/lib/i18n';
import { router } from '@inertiajs/react';
import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { firstFilled } from '@/lib/text';
import { Button } from '@noix-dev/brix-react';
import { UserForm, type GroupOption, type Option } from './user-form';
import type { CatalogueSection, EffectivePermission, PermissionMap } from '@/components/permissions/permission-matrix';

interface Props {
    user: ComponentProps<typeof UserForm>['initial'] & { id: string; firstname: string; lastname: string; email: string | null; login_enabled: boolean; groups: string[]; permissions: PermissionMap };
    isSelf: boolean;
    groupOptions: GroupOption[];
    catalogue: CatalogueSection[];
    canAssign: boolean;
    canAssignPrivileged: boolean;
    effective: Record<string, EffectivePermission>;
    departmentOptions: Option[]; locationOptions: Option[]; managerOptions: Option[];
    defaultLocale?: 'de' | 'en';
}

export default function EditUser({ user, isSelf, groupOptions, catalogue, canAssign, canAssignPrivileged, effective, departmentOptions, locationOptions, managerOptions, defaultLocale }: Props) {
    const eyebrow = useRecordEyebrow(firstFilled(`${user.firstname ?? ''} ${user.lastname ?? ''}`, user.email, t('users.fallback')), `/app/users/${user.id}`);
    return (
        <UserForm
            title={t('users.edit_title')}
            breadcrumbs={[{ label: t('nav.item.users'), href: '/app/users' }, { label: user.email ?? t('users.fallback') }]}
            eyebrow={eyebrow}
            cancelHref={`/app/users/${user.id}`}
            actions={user.email ? (
                <Button type="button" variant="outline" onClick={() => router.post(`/app/users/${user.id}/send-reset`)}>
                    {t('users.send_reset')}
                </Button>
            ) : undefined}
            initial={user} submitUrl={`/app/users/${user.id}`} method="put" isSelf={isSelf}
            groupOptions={groupOptions} catalogue={catalogue} canAssign={canAssign} canAssignPrivileged={canAssignPrivileged} effective={effective}
            departmentOptions={departmentOptions} locationOptions={locationOptions} managerOptions={managerOptions} defaultLocale={defaultLocale} />
    );
}
