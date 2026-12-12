import { router, usePage } from '@inertiajs/react';
import { UserMenu as BrixUserMenu } from '@noix-dev/brix-react';
import type { PageProps } from '@/types';

export function UserMenu() {
    const user = usePage<PageProps>().props.auth.user;
    const name = user?.name || user?.email || 'Account';
    return (
        <BrixUserMenu
            name={name}
            secondary={user?.name ? (user.email ?? undefined) : undefined}
            items={[]}
            leave={{ id: 'logout', label: 'Log out' }}
            onSelect={(id) => { if (id === 'logout') router.post('/app/logout'); }}
        />
    );
}
