<?php

namespace App\Support;

use App\Settings\AlertSettings;
use App\Settings\WarrantySettings;

/**
 * The warning windows, in days, that the asset detail uses to raise signals.
 */
class SignalWindows
{
    /**
     * @return array{audit: int, checkin: int, warranty: int}
     */
    public static function current(): array
    {
        $alerts = app(AlertSettings::class);
        $leadDays = app(WarrantySettings::class)->lead_days;

        return [
            'audit' => (int) $alerts->audit_warning_days,
            'checkin' => (int) $alerts->checkin_warning_days,
            // The earliest warning is the widest window; none configured means no window.
            'warranty' => $leadDays === [] ? 0 : (int) max($leadDays),
        ];
    }
}
