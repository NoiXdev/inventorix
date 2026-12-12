import AppLayout from '@/layouts/app-layout';
import { LicenseForm, type LicenseOptions } from './license-form';

export default function CreateLicense(options: LicenseOptions) {
    return (
        <AppLayout title="New license" breadcrumbs={[{ label: 'Licenses', href: '/app/licenses' }, { label: 'New' }]}>
            <LicenseForm options={options} submitUrl="/app/licenses" method="post" />
        </AppLayout>
    );
}
