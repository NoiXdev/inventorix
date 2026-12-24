import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import { DepreciationForm } from './depreciation-form';
import type { Depreciation, Option } from './types';

export default function EditDepreciation({ depreciation, typeOptions }: { depreciation: Depreciation; typeOptions: Option[] }) {
    const eyebrow = useRecordEyebrow(depreciation.name);
    return (
        <DepreciationForm
            title={t('depreciations.edit_title')}
            breadcrumbs={[{ label: t('nav.item.depreciations'), href: '/app/depreciations' }, { label: depreciation.name }]}
            eyebrow={eyebrow}
            cancelHref="/app/depreciations"
            initial={depreciation}
            typeOptions={typeOptions}
            submitUrl={`/app/depreciations/${depreciation.id}`}
            method="put" />
    );
}
