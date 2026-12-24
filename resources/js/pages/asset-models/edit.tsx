import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import { AssetModelForm, type AssetModelInitial, type AssetModelOptions } from './asset-model-form';

export default function EditAssetModel({ assetModel, ...options }: AssetModelOptions & { assetModel: AssetModelInitial }) {
    const eyebrow = useRecordEyebrow(assetModel.name);
    return (
        <AssetModelForm {...options}
            title={t('asset_models.edit_title')}
            breadcrumbs={[{ label: t('nav.item.asset_models'), href: '/app/asset-models' }, { label: assetModel.name }]}
            eyebrow={eyebrow}
            cancelHref="/app/asset-models"
            initial={assetModel}
            submitUrl={`/app/asset-models/${assetModel.id}`}
            method="put" />
    );
}
