import AppLayout from '@/layouts/app-layout';
import { t } from '@/lib/i18n';
import { LocationForm, type LocationInitial, type LocationOptions } from './location-form';

export default function EditLocation({ location, ...options }: LocationOptions & { location: LocationInitial }) {
    return (
        <AppLayout title={t('locations.edit_title')} breadcrumbs={[{ label: t('nav.item.locations'), href: '/app/locations' }, { label: location.name ?? t('locations.fallback') }]}>
            <LocationForm initial={location} options={options} submitUrl={`/app/locations/${location.id}`} method="put" />
        </AppLayout>
    );
}
