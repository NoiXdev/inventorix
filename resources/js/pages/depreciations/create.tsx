import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import { DepreciationForm } from './depreciation-form';
import type { Option } from './types';

export default function CreateDepreciation({ typeOptions }: { typeOptions: Option[] }) {
    const eyebrow = useRecordEyebrow();
    return (
        <DepreciationForm
            title={t('depreciations.new')}
            breadcrumbs={[{ label: t('nav.item.depreciations'), href: '/app/depreciations' }, { label: t('common.new') }]}
            eyebrow={eyebrow}
            cancelHref="/app/depreciations"
            typeOptions={typeOptions}
            submitUrl="/app/depreciations"
            method="post" />
    );
}
