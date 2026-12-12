import AppLayout from '@/layouts/app-layout';
import { DepreciationForm } from './depreciation-form';
import type { Option } from './types';

export default function CreateDepreciation({ typeOptions }: { typeOptions: Option[] }) {
    return (
        <AppLayout title="New depreciation" breadcrumbs={[{ label: 'Depreciations', href: '/app/depreciations' }, { label: 'New' }]}>
            <DepreciationForm typeOptions={typeOptions} submitUrl="/app/depreciations" method="post" />
        </AppLayout>
    );
}
