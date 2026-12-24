import { AssetForm, type AssetOptions, type AssetInitial } from './asset-form';
import { t } from '@/lib/i18n';

interface Props extends AssetOptions { asset: AssetInitial; }

export default function EditAsset({ asset, ...options }: Props) {
    const show = `/app/assets/${asset.id}`;
    const label = t('nav.item.assets');
    return (
        <AssetForm
            title={t('assets.edit_title')}
            breadcrumbs={[{ label, href: '/app/assets' }, { label: asset.name ?? asset.asset_tag ?? asset.serial ?? t('common.asset') }]}
            eyebrow={{ label: asset.asset_tag ? `${label} · ${asset.asset_tag}` : label, href: show }}
            cancelHref={show}
            initial={asset}
            options={options}
            submitUrl={show}
            method="put"
        />
    );
}
