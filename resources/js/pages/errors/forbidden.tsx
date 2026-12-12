import { Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Button, EmptyState } from '@noix-dev/brix-react';

export default function Forbidden() {
    return (
        <AppLayout title="Not allowed" breadcrumbs={[{ label: 'Not allowed' }]}>
            <EmptyState
                variant="no-access"
                size="page"
                titleAs="h2"
                title="You don't have access to this page"
                description="Your account is missing the permission this page needs. Ask an administrator if you think that is a mistake."
                actions={<Button asChild><Link href="/app">Back to the dashboard</Link></Button>}
            />
        </AppLayout>
    );
}
