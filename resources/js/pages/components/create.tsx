import AppLayout from '@/layouts/app-layout';
import { ComponentForm, type ComponentOptions } from './component-form';

export default function CreateComponent(options: ComponentOptions) {
    return (
        <AppLayout title="New component" breadcrumbs={[{ label: 'Components', href: '/app/components' }, { label: 'New' }]}>
            <ComponentForm options={options} submitUrl="/app/components" method="post" />
        </AppLayout>
    );
}
