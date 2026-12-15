import AppLayout from '@/layouts/app-layout';
import { t } from '@/lib/i18n';
import { DepreciationForm } from './depreciation-form';
import type { Depreciation, Option } from './types';

export default function EditDepreciation({ depreciation, typeOptions }: { depreciation: Depreciation; typeOptions: Option[] }) {
    return (
        <AppLayout title={t('depreciations.edit_title')} breadcrumbs={[{ label: t('nav.item.depreciations'), href: '/app/depreciations' }, { label: depreciation.name }]}>
            <DepreciationForm initial={depreciation} typeOptions={typeOptions} submitUrl={`/app/depreciations/${depreciation.id}`} method="put" />
        </AppLayout>
    );
}
