import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import en from '@/lang/en.json';
import { useDictionary } from '@/lib/i18n';

// Tests run in English: t()/tc() read the generated en.json, formatters use en-GB.
useDictionary('en', en);

// `globals: false` in vitest.config.ts means @testing-library/react's
// auto-cleanup (which relies on a global `afterEach`) never registers,
// so unmounted renders leak across tests within the same file. Register
// it explicitly to keep each test's DOM isolated.
afterEach(() => {
    cleanup();
});

// DOM APIs the Radix-based Brix controls (Select, Switch, Checkbox) call and happy-dom lacks.
// Installed only where missing, so a real implementation or a suite's own spy is never replaced.
if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class {
        observe(): void {}
        unobserve(): void {}
        disconnect(): void {}
    } as unknown as typeof ResizeObserver;
}
if (typeof Element.prototype.scrollIntoView !== 'function') {
    Element.prototype.scrollIntoView = function scrollIntoView(): void {};
}
if (typeof Element.prototype.hasPointerCapture !== 'function') {
    Element.prototype.hasPointerCapture = function hasPointerCapture(): boolean {
        return false;
    };
}
