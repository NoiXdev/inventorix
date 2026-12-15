import { Pagination, UiLabelsProvider, useUiLabels } from '@noix-dev/brix-react';
import type { ComponentProps } from 'react';
import { t } from '@/lib/i18n';

/** The server never returns more than this many rows per page. */
export const MAX_PER_PAGE = 100;

type Props = Omit<ComponentProps<typeof Pagination>, 'onPerPageChange' | 'showAll'> & {
    /** Called with a concrete page size; Brix's "all" is mapped to MAX_PER_PAGE. */
    onPerPageChange: (size: number) => void;
};

/** Brix Pagination whose "show all" option is honest about the server cap. */
export function AppPagination({ onPerPageChange, perPage, ...rest }: Props) {
    const labels = useUiLabels();
    return (
        <UiLabelsProvider labels={{
            ...labels,
            pagerShowAll: t('table.show_max', { max: MAX_PER_PAGE }),
            pagerShowAllActive: t('table.max_active', { max: MAX_PER_PAGE }),
            pagerShowAllTitle: t('table.show_max_title', { max: MAX_PER_PAGE }),
            pagerShowAllText: t('table.show_max_text', { max: MAX_PER_PAGE }),
            pagerShowAllHint: t('table.show_max_hint', { max: MAX_PER_PAGE }),
        }}>
            <Pagination
                {...rest}
                perPage={perPage}
                showAll={perPage === MAX_PER_PAGE}
                onPerPageChange={(size) => onPerPageChange(size === 'all' ? MAX_PER_PAGE : size)}
            />
        </UiLabelsProvider>
    );
}
