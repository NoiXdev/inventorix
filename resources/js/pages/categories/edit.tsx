import AppLayout from '@/layouts/app-layout';
import { t } from '@/lib/i18n';
import { CategoryForm, type CategoryInitial, type Option } from './category-form';

export default function EditCategory({ category, typeOptions }: { category: CategoryInitial; typeOptions: Option[] }) {
    return (
        <AppLayout title={t('categories.edit_title')} breadcrumbs={[{ label: t('nav.item.categories'), href: '/app/categories' }, { label: category.name }]}>
            <CategoryForm initial={category} typeOptions={typeOptions} submitUrl={`/app/categories/${category.id}`} method="put" />
        </AppLayout>
    );
}
