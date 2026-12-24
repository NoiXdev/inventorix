import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import { CategoryForm, type CategoryInitial, type Option } from './category-form';

export default function EditCategory({ category, typeOptions }: { category: CategoryInitial; typeOptions: Option[] }) {
    const eyebrow = useRecordEyebrow(category.name);
    return (
        <CategoryForm
            title={t('categories.edit_title')}
            breadcrumbs={[{ label: t('nav.item.categories'), href: '/app/categories' }, { label: category.name }]}
            eyebrow={eyebrow}
            cancelHref="/app/categories"
            initial={category}
            typeOptions={typeOptions}
            submitUrl={`/app/categories/${category.id}`}
            method="put"
        />
    );
}
