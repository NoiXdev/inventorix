import { Pagination, UiLabelsProvider, useUiLabels } from '@noix-dev/brix-react';
import type { ComponentProps } from 'react';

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
            pagerShowAll: `Show ${MAX_PER_PAGE} per page`,
            pagerShowAllActive: `${MAX_PER_PAGE} per page`,
            pagerShowAllTitle: `Show ${MAX_PER_PAGE} entries per page?`,
            pagerShowAllText: `Up to ${MAX_PER_PAGE} entries are loaded at once. This can take a little longer.`,
            pagerShowAllHint: `At most ${MAX_PER_PAGE} entries are shown at once – continue with ›.`,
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
