import AppLayout from '@/layouts/app-layout';
import { ComponentForm, type ComponentOptions } from './component-form';
import { t } from '@/lib/i18n';

export default function CreateComponent(options: ComponentOptions) {
    return (
        <AppLayout title={t('components.new')} breadcrumbs={[{ label: t('components.title'), href: '/app/components' }, { label: t('common.new') }]}>
            <ComponentForm options={options} submitUrl="/app/components" method="post" />
        </AppLayout>
    );
}
