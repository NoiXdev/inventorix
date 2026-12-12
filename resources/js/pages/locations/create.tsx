import AppLayout from '@/layouts/app-layout';
import { LocationForm, type LocationOptions } from './location-form';

export default function CreateLocation(options: LocationOptions) {
    return (
        <AppLayout title="New location" breadcrumbs={[{ label: 'Locations', href: '/app/locations' }, { label: 'New' }]}>
            <LocationForm options={options} submitUrl="/app/locations" method="post" />
        </AppLayout>
    );
}
