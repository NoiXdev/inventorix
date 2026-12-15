import { afterEach, describe, expect, it } from 'vitest';
import en from '@/lang/en.json';
import de from '@/lang/de.json';
import { useDictionary } from '@/lib/i18n';
import { hardwareError } from '../hardware-error';

describe('hardwareError', () => {
    afterEach(() => useDictionary('en', en));

    it('shows a translated message with the technical detail', () => {
        expect(hardwareError('qr_print.print_failed', new Error('USB write failed: stall'))).toBe('Printing failed. Details: USB write failed: stall');
        useDictionary('de', de);
        expect(hardwareError('qr_print.pair_failed', new Error('The device is not a Brother QL-800.')))
            .toBe('Der Drucker konnte nicht gekoppelt werden. Details: The device is not a Brother QL-800.');
    });

    it('shows only the message when there is no detail', () => {
        expect(hardwareError('qr_print.print_failed', undefined)).toBe('Printing failed.');
        expect(hardwareError('qr_print.print_failed', new Error(''))).toBe('Printing failed.');
    });
});
