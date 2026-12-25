import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import type { CatalogueSection } from '@/components/permissions/permission-matrix';
import { GroupForm } from './group-form';
import type { Group } from './types';

export default function EditGroup({ group, catalogue }: { group: Group; catalogue: CatalogueSection[] }) {
    const eyebrow = useRecordEyebrow(group.name);
    return (
        <GroupForm
            title={t('groups.edit_title')}
            breadcrumbs={[{ label: t('nav.item.settings'), href: '/app/settings' }, { label: t('nav.item.groups'), href: '/app/groups' }, { label: group.name }]}
            eyebrow={eyebrow}
            cancelHref="/app/groups"
            initial={group}
            catalogue={catalogue}
            submitUrl={`/app/groups/${group.id}`}
            method="put"
        />
    );
}
