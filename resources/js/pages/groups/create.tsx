import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import type { CatalogueSection } from '@/components/permissions/permission-matrix';
import { GroupForm } from './group-form';

export default function CreateGroup({ catalogue }: { catalogue: CatalogueSection[] }) {
    const eyebrow = useRecordEyebrow();
    return (
        <GroupForm
            title={t('groups.new')}
            breadcrumbs={[{ label: t('nav.item.settings'), href: '/app/settings' }, { label: t('nav.item.groups'), href: '/app/groups' }, { label: t('common.new') }]}
            eyebrow={eyebrow}
            cancelHref="/app/groups"
            catalogue={catalogue}
            submitUrl="/app/groups"
            method="post"
        />
    );
}
