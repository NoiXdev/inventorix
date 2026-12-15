import AppLayout from '@/layouts/app-layout';
import { t } from '@/lib/i18n';
import { LocationForm, type LocationOptions } from './location-form';

export default function CreateLocation(options: LocationOptions) {
    return (
        <AppLayout title={t('locations.new')} breadcrumbs={[{ label: t('nav.item.locations'), href: '/app/locations' }, { label: t('common.new') }]}>
            <LocationForm options={options} submitUrl="/app/locations" method="post" />
        </AppLayout>
    );
}
