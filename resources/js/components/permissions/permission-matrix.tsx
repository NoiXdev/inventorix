import { Checkbox, SegmentedChoice } from '@noix-dev/brix-react';
import { t } from '@/lib/i18n';

export type CatalogueSection = { section: string; label: string; permissions: { value: string; label: string }[] };
export type PermissionState = 1 | -1;
export type PermissionMap = Record<string, PermissionState>;
export type EffectivePermission = { granted: boolean; via: string | null };

export interface PermissionMatrixProps {
    catalogue: CatalogueSection[];
    mode: 'grant' | 'tristate';
    value: Record<string, 1 | -1>;
    onChange(v: Record<string, 1 | -1>): void;
    effective?: Record<string, EffectivePermission>;
    hidePrivileged?: boolean;
}

const PRIVILEGED = ['superuser', 'admin'];
const isPrivileged = (key: string) => PRIVILEGED.includes(key);

/** The three choices of a tristate row; the segmented choice speaks strings. */
const tristate = () => [
    { value: 'inherit', label: t('permissions.inherit') },
    { value: 'grant', label: t('permissions.grant') },
    { value: 'deny', label: t('permissions.deny') },
];
const toChoice = (state: PermissionState | null) => (state === 1 ? 'grant' : state === -1 ? 'deny' : 'inherit');
const fromChoice = (choice: string): PermissionState | null => (choice === 'grant' ? 1 : choice === 'deny' ? -1 : null);
/** A chosen Deny is tinted in the danger role, so it does not look like a chosen Grant. */
const DENY_TINT = '[&_[aria-checked=true]]:border-destructive [&_[aria-checked=true]]:bg-destructive/10 [&_[aria-checked=true]]:text-destructive-on-wash';

function effectiveText(e?: EffectivePermission): string | null {
    if (!e) return null;
    return e.granted ? (e.via ? t('permissions.granted_by', { via: e.via }) : t('permissions.granted')) : t('permissions.not_granted');
}

export function PermissionMatrix({ catalogue, mode, value, onChange, effective, hidePrivileged = false }: PermissionMatrixProps) {
    const set = (key: string, state: PermissionState | null) => {
        const next = { ...value };
        if (state === null) delete next[key];
        else next[key] = state;
        onChange(next);
    };

    const toggleAll = (keys: string[]) => {
        const next = { ...value };
        const allGranted = keys.every((k) => next[k] === 1);
        for (const k of keys) {
            if (allGranted) delete next[k];
            else next[k] = 1;
        }
        onChange(next);
    };

    return (
        <div className="divide-y rounded-md border">
            {catalogue.map((section) => {
                const permissions = section.permissions.filter((p) => !(hidePrivileged && isPrivileged(p.value)));
                if (permissions.length === 0) return null;
                // Superuser/admin are never part of "all"; they are granted deliberately.
                const bulkKeys = permissions.filter((p) => !isPrivileged(p.value)).map((p) => p.value);
                const allGranted = bulkKeys.length > 0 && bulkKeys.every((k) => value[k] === 1);

                return (
                    <div key={section.section} className="grid gap-3 p-4 md:grid-cols-[12rem_1fr]" data-section={section.section}>
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">{section.label}</span>
                            {bulkKeys.length > 0 && (
                                <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                    <Checkbox
                                        aria-label={t('permissions.all_of', { section: section.label })}
                                        value={allGranted}
                                        onValueChange={() => toggleAll(bulkKeys)}
                                    />
                                    {t('permissions.all')}
                                </label>
                            )}
                        </div>
                        <div className="flex flex-wrap gap-x-6 gap-y-3">
                            {permissions.map((p) => {
                                const name = `${section.label} ${p.label}`;
                                const privileged = isPrivileged(p.value);
                                const current = value[p.value] ?? null;
                                const effectiveLabel = mode === 'tristate' ? effectiveText(effective?.[p.value]) : null;
                                return (
                                    <div key={p.value} className="flex flex-col gap-1">
                                        {mode === 'grant' ? (
                                            <label className="flex items-center gap-2 text-sm">
                                                <Checkbox
                                                    aria-label={name}
                                                    value={current === 1}
                                                    onValueChange={(c) => set(p.value, c ? 1 : null)}
                                                />
                                                {p.label}
                                            </label>
                                        ) : (
                                            <>
                                                <span className="text-sm">{p.label}</span>
                                                <SegmentedChoice
                                                    groupLabel={name}
                                                    options={tristate()}
                                                    value={toChoice(current)}
                                                    onValueChange={(choice) => set(p.value, fromChoice(choice))}
                                                    testidPrefix={`permission-${p.value}`}
                                                    data-choice={toChoice(current)}
                                                    className={current === -1 ? DENY_TINT : undefined}
                                                />
                                                {effectiveLabel && <span className="text-xs text-muted-foreground">{effectiveLabel}</span>}
                                            </>
                                        )}
                                        {privileged && p.value === 'superuser' && (
                                            <span className="max-w-56 text-xs text-warning-on-wash">{t('permissions.superuser_hint')}</span>
                                        )}
                                        {privileged && p.value === 'admin' && (
                                            <span className="max-w-56 text-xs text-warning-on-wash">{t('permissions.admin_hint')}</span>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
