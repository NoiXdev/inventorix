import AppLayout from '@/layouts/app-layout';
import { ConsumableForm, type ConsumableInitial, type ConsumableOptions } from './consumable-form';

export default function EditConsumable({ consumable, ...options }: ConsumableOptions & { consumable: ConsumableInitial }) {
    return (
        <AppLayout title="Edit consumable" breadcrumbs={[{ label: 'Consumables', href: '/app/consumables' }, { label: consumable.name ?? 'Consumable' }]}>
            <ConsumableForm initial={consumable} options={options} submitUrl={`/app/consumables/${consumable.id}`} method="put" />
        </AppLayout>
    );
}
