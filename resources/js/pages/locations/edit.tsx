import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import { LocationForm, type LocationInitial, type LocationOptions } from './location-form';

export default function EditLocation({ location, ...options }: LocationOptions & { location: LocationInitial }) {
    const eyebrow = useRecordEyebrow(location.name);
    return (
        <LocationForm
            title={t('locations.edit_title')}
            breadcrumbs={[{ label: t('nav.item.locations'), href: '/app/locations' }, { label: location.name ?? t('locations.item_fallback') }]}
            eyebrow={eyebrow}
            cancelHref="/app/locations"
            initial={location}
            options={options}
            submitUrl={`/app/locations/${location.id}`}
            method="put"
        />
    );
}
