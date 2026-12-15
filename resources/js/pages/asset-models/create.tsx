import AppLayout from '@/layouts/app-layout';
import { t } from '@/lib/i18n';
import { AssetModelForm, type AssetModelOptions } from './asset-model-form';

export default function CreateAssetModel(options: AssetModelOptions) {
    return (
        <AppLayout title={t('asset_models.new')} breadcrumbs={[{ label: t('nav.item.asset_models'), href: '/app/asset-models' }, { label: t('common.new') }]}>
            <AssetModelForm {...options} submitUrl="/app/asset-models" method="post" />
        </AppLayout>
    );
}
