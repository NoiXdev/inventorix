import { AssetForm, type AssetOptions } from './asset-form';
import { t } from '@/lib/i18n';

export default function CreateAsset({ forceId, ...props }: AssetOptions & { forceId?: string | null }) {
    return (
        <AssetForm
            title={t('assets.new')}
            breadcrumbs={[{ label: t('nav.item.assets'), href: '/app/assets' }, { label: t('common.new') }]}
            eyebrow={{ label: t('nav.item.assets'), href: '/app/assets' }}
            cancelHref="/app/assets"
            options={props}
            submitUrl="/app/assets"
            method="post"
            forceId={forceId}
        />
    );
}
