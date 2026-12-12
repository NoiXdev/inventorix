import AppLayout from '@/layouts/app-layout';
import { AssetModelForm, type AssetModelOptions } from './asset-model-form';

export default function CreateAssetModel(options: AssetModelOptions) {
    return (
        <AppLayout title="New asset model" breadcrumbs={[{ label: 'Asset models', href: '/app/asset-models' }, { label: 'New' }]}>
            <AssetModelForm {...options} submitUrl="/app/asset-models" method="post" />
        </AppLayout>
    );
}
