import AppLayout from '@/layouts/app-layout';
import { t } from '@/lib/i18n';
import type { CatalogueSection } from '@/components/permissions/permission-matrix';
import { GroupForm } from './group-form';

export default function CreateGroup({ catalogue }: { catalogue: CatalogueSection[] }) {
    return (
        <AppLayout title={t('groups.new')} breadcrumbs={[{ label: t('nav.item.settings'), href: '/app/settings' }, { label: t('nav.item.groups'), href: '/app/groups' }, { label: t('common.new') }]}>
            <GroupForm catalogue={catalogue} submitUrl="/app/groups" method="post" />
        </AppLayout>
    );
}
