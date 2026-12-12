import AppLayout from '@/layouts/app-layout';
import { AssetModelForm, type AssetModelInitial, type AssetModelOptions } from './asset-model-form';

export default function EditAssetModel({ assetModel, ...options }: AssetModelOptions & { assetModel: AssetModelInitial }) {
    return (
        <AppLayout title="Edit asset model" breadcrumbs={[{ label: 'Asset models', href: '/app/asset-models' }, { label: assetModel.name }]}>
            <AssetModelForm {...options} initial={assetModel}
                submitUrl={`/app/asset-models/${assetModel.id}`} method="put" />
        </AppLayout>
    );
}
