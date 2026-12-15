import AppLayout from '@/layouts/app-layout';
import { t } from '@/lib/i18n';
import { CategoryForm, type Option } from './category-form';

export default function CreateCategory({ typeOptions }: { typeOptions: Option[] }) {
    return (
        <AppLayout title={t('categories.new')} breadcrumbs={[{ label: t('nav.item.categories'), href: '/app/categories' }, { label: t('common.new') }]}>
            <CategoryForm typeOptions={typeOptions} submitUrl="/app/categories" method="post" />
        </AppLayout>
    );
}
