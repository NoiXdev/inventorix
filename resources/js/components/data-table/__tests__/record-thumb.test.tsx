import { render } from '@testing-library/react';
import { Factory } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { RecordThumb } from '../record-thumb';

describe('RecordThumb', () => {
    it('shows the image when there is one', () => {
        const { container } = render(<RecordThumb src="/logo.png" icon={Factory} />);
        expect(container.querySelector('img')).toHaveAttribute('src', '/logo.png');
        expect(container.querySelector('svg')).toBeNull();
    });

    it('shows the area icon, unframed, when there is no image', () => {
        const { container } = render(<RecordThumb src={null} icon={Factory} />);
        expect(container.querySelector('img')).toBeNull();
        const icon = container.querySelector('svg');
        expect(icon).not.toBeNull();
        expect(icon).toHaveAttribute('aria-hidden', 'true');
        // A framed empty square reads as a checkbox: the fallback carries no border.
        expect(container.querySelector('.border')).toBeNull();
    });
});
