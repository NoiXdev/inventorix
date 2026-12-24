import { AppearancePicker } from '@noix-dev/brix-react';
import { useAppearance } from '@/hooks/use-appearance';

/**
 * The Brix appearance picker, with the colour mode bound to `use-appearance`, which keeps the
 * `appearance` storage key the pre-paint script in app.blade.php reads. The two densities are
 * uncontrolled: the picker stores them as `inventorix.tableDensity` / `inventorix.pageDensity`
 * and applies them itself; the same script restores them before first paint.
 */
export function AppearanceControl() {
    const { appearance, updateAppearance } = useAppearance();
    return (
        <AppearancePicker
            layout="popover"
            align="end"
            themes={['noix']}
            storagePrefix="inventorix"
            groups={['mode', 'tableDensity', 'pageDensity']}
            mode={appearance}
            onModeChange={updateAppearance}
        />
    );
}
