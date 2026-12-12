import AppLayout from '@/layouts/app-layout';
import { ConsumableForm, type ConsumableOptions } from './consumable-form';

export default function CreateConsumable(options: ConsumableOptions) {
    return (
        <AppLayout title="New consumable" breadcrumbs={[{ label: 'Consumables', href: '/app/consumables' }, { label: 'New' }]}>
            <ConsumableForm options={options} submitUrl="/app/consumables" method="post" />
        </AppLayout>
    );
}
