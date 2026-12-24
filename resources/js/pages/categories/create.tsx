import { useRecordEyebrow } from '@/hooks/use-nav-entry';
import { t } from '@/lib/i18n';
import { CategoryForm, type Option } from './category-form';

export default function CreateCategory({ typeOptions }: { typeOptions: Option[] }) {
    const eyebrow = useRecordEyebrow();
    return (
        <CategoryForm
            title={t('categories.new')}
            breadcrumbs={[{ label: t('nav.item.categories'), href: '/app/categories' }, { label: t('common.new') }]}
            eyebrow={eyebrow}
            cancelHref="/app/categories"
            typeOptions={typeOptions}
            submitUrl="/app/categories"
            method="post"
        />
    );
}
