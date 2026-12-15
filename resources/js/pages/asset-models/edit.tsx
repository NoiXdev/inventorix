import AppLayout from '@/layouts/app-layout';
import { t } from '@/lib/i18n';
import { AssetModelForm, type AssetModelInitial, type AssetModelOptions } from './asset-model-form';

export default function EditAssetModel({ assetModel, ...options }: AssetModelOptions & { assetModel: AssetModelInitial }) {
    return (
        <AppLayout title={t('asset_models.edit_title')} breadcrumbs={[{ label: t('nav.item.asset_models'), href: '/app/asset-models' }, { label: assetModel.name }]}>
            <AssetModelForm {...options} initial={assetModel}
                submitUrl={`/app/asset-models/${assetModel.id}`} method="put" />
        </AppLayout>
    );
}
