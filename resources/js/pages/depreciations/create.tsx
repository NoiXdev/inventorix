import AppLayout from '@/layouts/app-layout';
import { t } from '@/lib/i18n';
import { DepreciationForm } from './depreciation-form';
import type { Option } from './types';

export default function CreateDepreciation({ typeOptions }: { typeOptions: Option[] }) {
    return (
        <AppLayout title={t('depreciations.new')} breadcrumbs={[{ label: t('nav.item.depreciations'), href: '/app/depreciations' }, { label: t('common.new') }]}>
            <DepreciationForm typeOptions={typeOptions} submitUrl="/app/depreciations" method="post" />
        </AppLayout>
    );
}
