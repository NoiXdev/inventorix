import AppLayout from '@/layouts/app-layout';
import { AssetForm, type AssetOptions, type AssetInitial } from './asset-form';
import { t } from '@/lib/i18n';

interface Props extends AssetOptions { asset: AssetInitial; }

export default function EditAsset({ asset, ...options }: Props) {
    return (
        <AppLayout title={t('assets.edit_title')} breadcrumbs={[{ label: t('nav.item.assets'), href: '/app/assets' }, { label: asset.name ?? asset.asset_tag ?? asset.serial ?? t('common.asset') }]}>
            <AssetForm initial={asset} options={options} submitUrl={`/app/assets/${asset.id}`} method="put" />
        </AppLayout>
    );
}
