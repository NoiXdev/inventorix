import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FactGrid, FactGroup } from '../fact-group';

describe('FactGroup', () => {
    it('draws the title and the facts, preferring a node over the text', () => {
        const { container } = render(
            <FactGrid>
                <FactGroup title="General" items={[
                    { label: 'Serial', value: 'SN-1' },
                    { label: 'Owner', value: 'Ada', node: <b>Ada!</b> },
                ]} />
            </FactGrid>,
        );
        expect(screen.getByRole('heading', { level: 2, name: 'General' })).toBeInTheDocument();
        expect(screen.getByText('SN-1')).toBeInTheDocument();
        expect(screen.getByText('Ada!')).toBeInTheDocument();
        expect(container.firstElementChild).toHaveClass('lg:grid-cols-2');
    });
});
