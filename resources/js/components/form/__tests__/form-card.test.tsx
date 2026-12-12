import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FormCard, FormCardContent, FormCardFooter, FormCardHeader } from '../form-card';

describe('FormCard', () => {
    it('renders a header with title and description above the content', () => {
        render(
            <FormCard>
                <FormCardHeader title="General" description="Basic data" />
                <FormCardContent><input aria-label="Name" /></FormCardContent>
            </FormCard>,
        );
        expect(screen.getByText('General')).toBeInTheDocument();
        expect(screen.getByText('Basic data')).toBeInTheDocument();
        const header = screen.getByText('General').closest('[data-slot="card-header"]')!;
        const content = screen.getByLabelText('Name').closest('[data-slot="card-content"]')!;
        expect(header.compareDocumentPosition(content) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('renders an optional footer after the content', () => {
        render(
            <FormCard>
                <FormCardContent><input aria-label="Name" /></FormCardContent>
                <FormCardFooter>Save</FormCardFooter>
            </FormCard>,
        );
        const content = screen.getByLabelText('Name');
        expect(content.compareDocumentPosition(screen.getByText('Save')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('omits title and description when not given', () => {
        const { container } = render(<FormCard><FormCardHeader /></FormCard>);
        expect(container.querySelector('[data-slot="card-title"]')).toBeNull();
        expect(container.querySelector('[data-slot="card-description"]')).toBeNull();
    });
});
