<?php

namespace App\Enums;

enum MaintenanceType: string
{
    case MAINTENANCE = 'maintenance';
    case REPAIR = 'repair';
    case UPGRADE = 'upgrade';
    case CALIBRATION = 'calibration';
    case SOFTWARE_SUPPORT = 'software_support';
    case HARDWARE_SUPPORT = 'hardware_support';
    case CONFIGURATION_CHANGE = 'configuration_change';
    case INSPECTION = 'inspection';

    public function label(): string
    {
        return __('enums.maintenance_type.'.$this->value);
    }

    /** @return list<array{value: string, label: string}> */
    public static function options(): array
    {
        return array_map(
            fn (self $t): array => ['value' => $t->value, 'label' => $t->label()],
            self::cases(),
        );
    }
}
