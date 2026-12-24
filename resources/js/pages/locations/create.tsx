import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import { LocationForm, type LocationOptions } from './location-form';

export default function CreateLocation(options: LocationOptions) {
    const eyebrow = useRecordEyebrow();
    return (
        <LocationForm
            title={t('locations.new')}
            breadcrumbs={[{ label: t('nav.item.locations'), href: '/app/locations' }, { label: t('common.new') }]}
            eyebrow={eyebrow}
            cancelHref="/app/locations"
            options={options}
            submitUrl="/app/locations"
            method="post"
        />
    );
}
