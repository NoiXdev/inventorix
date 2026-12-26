import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BlockTitle } from '../block-title';

describe('BlockTitle', () => {
    it('renders an h2 with the given id', () => {
        render(<BlockTitle id="t1">Groups</BlockTitle>);
        const h = screen.getByRole('heading', { level: 2, name: 'Groups' });
        expect(h).toHaveAttribute('id', 't1');
    });
});
