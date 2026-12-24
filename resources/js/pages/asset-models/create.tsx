import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import { AssetModelForm, type AssetModelOptions } from './asset-model-form';

export default function CreateAssetModel(options: AssetModelOptions) {
    const eyebrow = useRecordEyebrow();
    return (
        <AssetModelForm {...options}
            title={t('asset_models.new')}
            breadcrumbs={[{ label: t('nav.item.asset_models'), href: '/app/asset-models' }, { label: t('common.new') }]}
            eyebrow={eyebrow}
            cancelHref="/app/asset-models"
            submitUrl="/app/asset-models"
            method="post" />
    );
}
