import AppLayout from '@/layouts/app-layout';
import { KitForm, type KitInitial, type KitOptions } from './kit-form';

export default function EditKit({ kit, ...options }: KitOptions & { kit: KitInitial }) {
    return (
        <AppLayout title="Edit kit" breadcrumbs={[{ label: 'Kits', href: '/app/kits' }, { label: kit.name }]}>
            <KitForm initial={kit} options={options} submitUrl={`/app/kits/${kit.id}`} method="put" />
        </AppLayout>
    );
}
