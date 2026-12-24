import { describe, expect, it } from 'vitest';
import { assetSignals, blockedSignal, localToday, type SignalWindows } from '../signals';

const today = '2026-12-23';
const windows: SignalWindows = { audit: 14, checkin: 7, warranty: 90 };
const none = { nextAuditDate: null, expectedCheckin: null, warrantyEnd: null };

const keys = (signals: ReturnType<typeof assetSignals>) => signals.map((s) => s.key);

describe('assetSignals', () => {
    it('flags an audit before today as danger', () => {
        const [signal] = assetSignals({ ...none, nextAuditDate: '2026-12-22' }, windows, today);
        expect(signal.key).toBe('audit');
        expect(signal.tone).toBe('danger');
        expect(signal.text).toContain('22/12/2026');
    });

    it('warns of an audit exactly at the end of its window', () => {
        const [signal] = assetSignals({ ...none, nextAuditDate: '2027-01-06' }, windows, today);
        expect(signal.key).toBe('audit');
        expect(signal.tone).toBe('warning');
        expect(signal.text).toContain('14');
    });

    it('says nothing of an audit one day past its window', () => {
        expect(assetSignals({ ...none, nextAuditDate: '2027-01-07' }, windows, today)).toEqual([]);
    });

    it('warns of a checkin due today', () => {
        const [signal] = assetSignals({ ...none, expectedCheckin: '2026-12-23' }, windows, today);
        expect(signal.key).toBe('checkin');
        expect(signal.tone).toBe('warning');
    });

    it('warns of a warranty ending at the end of its window', () => {
        const [signal] = assetSignals({ ...none, warrantyEnd: '2027-03-23' }, windows, today);
        expect(signal.key).toBe('warranty');
        expect(signal.tone).toBe('warning');
    });

    it('with a warranty window of 0 only an ended warranty signals', () => {
        const zero = { ...windows, warranty: 0 };
        expect(assetSignals({ ...none, warrantyEnd: '2026-12-24' }, zero, today)).toEqual([]);
        const [signal] = assetSignals({ ...none, warrantyEnd: '2026-12-22' }, zero, today);
        expect(signal.key).toBe('warranty');
        expect(signal.tone).toBe('danger');
    });

    it('orders the signals audit, checkin, warranty', () => {
        const signals = assetSignals(
            { warrantyEnd: '2026-12-01', expectedCheckin: '2026-12-24', nextAuditDate: '2026-12-25' },
            windows,
            today,
        );
        expect(keys(signals)).toEqual(['audit', 'checkin', 'warranty']);
    });

    it('says nothing when no date is set', () => {
        expect(assetSignals(none, windows, today)).toEqual([]);
    });
});

describe('blockedSignal', () => {
    it('is empty without a reason', () => {
        expect(blockedSignal(null)).toEqual([]);
    });

    it('is one blocked warning carrying the reason', () => {
        expect(blockedSignal('None left')).toEqual([{ key: 'blocked', tone: 'warning', text: 'None left' }]);
    });
});

describe('localToday', () => {
    it('is the local calendar day as yyyy-mm-dd', () => {
        expect(localToday()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
});
