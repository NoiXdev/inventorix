import { AppearancePicker } from '@noix-dev/brix-react';
import { useAppearance } from '@/hooks/use-appearance';

/**
 * The Brix appearance picker, showing only the colour mode and bound to `use-appearance`, which
 * keeps the `appearance` storage key the pre-paint script in app.blade.php reads.
 */
export function AppearanceControl() {
    const { appearance, updateAppearance } = useAppearance();
    return (
        <AppearancePicker
            layout="popover"
            align="end"
            themes={['noix']}
            storagePrefix="inventorix"
            groups={['mode']}
            mode={appearance}
            onModeChange={updateAppearance}
        />
    );
}
