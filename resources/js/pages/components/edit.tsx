import AppLayout from '@/layouts/app-layout';
import { ComponentForm, type ComponentInitial, type ComponentOptions } from './component-form';

export default function EditComponent({ component, ...options }: ComponentOptions & { component: ComponentInitial }) {
    return (
        <AppLayout title="Edit component" breadcrumbs={[{ label: 'Components', href: '/app/components' }, { label: component.name ?? 'Component' }]}>
            <ComponentForm initial={component} options={options} submitUrl={`/app/components/${component.id}`} method="put" />
        </AppLayout>
    );
}
