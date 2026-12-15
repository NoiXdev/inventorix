<?php

namespace App\Support\Licenses;

use App\Models\Category;
use App\Models\Depreciation;
use App\Models\License;
use App\Models\Manufacturer;
use App\Models\Supplier;
use App\Support\History\HistoryText;
use Spatie\Activitylog\Models\Activity;

/** The history of a license: changes and seat check-outs / check-ins, newest first. */
class LicenseHistory
{
    /** field => key under history.field */
    private const LABELS = [
        'name' => 'name', 'category_id' => 'category', 'manufacturer_id' => 'manufacturer', 'supplier_id' => 'supplier',
        'depreciation_id' => 'depreciation', 'seats' => 'seats', 'licensed_to_name' => 'licensed_to',
        'licensed_to_email' => 'licensed_to_email', 'reassignable' => 'reassignable', 'maintained' => 'maintained',
        'requestable' => 'requestable', 'purchase_date' => 'purchase_date', 'purchase_cost' => 'purchase_cost',
        'order_number' => 'order_number', 'purchase_order' => 'purchase_order', 'expiration_date' => 'expiration_date',
        'termination_date' => 'termination_date', 'min_amt' => 'min_free_seats', 'notes' => 'notes',
    ];

    /** @return list<array<string, mixed>> */
    public static function for(License $license): array
    {
        return Activity::query()
            ->where('subject_type', $license->getMorphClass())
            ->where('subject_id', $license->id)
            ->with('causer')
            ->latest()->latest('id')
            ->get()
            ->map(function (Activity $a) {
                $new = (array) data_get($a->attribute_changes, 'attributes', []);
                $old = (array) data_get($a->attribute_changes, 'old', []);
                $changes = [];
                foreach ($new as $field => $value) {
                    if (isset(self::LABELS[$field])) {
                        $changes[] = [
                            'field' => $field, 'label' => HistoryText::field(self::LABELS[$field]),
                            'old' => self::resolve($field, $old[$field] ?? null), 'new' => self::resolve($field, $value),
                        ];
                    }
                }
                $target = HistoryText::target($a->getProperty('target'));

                return [
                    'id' => $a->id,
                    'event' => $a->event,
                    'event_label' => HistoryText::event($a),
                    'note' => trim(implode("\n", array_filter([$target, $a->getProperty('note')]))) ?: null,
                    'causer_name' => HistoryText::causer($a),
                    'created_at' => optional($a->created_at)->toDateTimeString(),
                    'changes' => $changes,
                ];
            })->all();
    }

    private static function resolve(string $field, mixed $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }
        if (is_bool($value)) {
            return HistoryText::yesNo($value);
        }

        return match ($field) {
            'category_id' => Category::withTrashed()->find($value)?->name ?? (string) $value,
            'manufacturer_id' => Manufacturer::withTrashed()->find($value)?->name ?? (string) $value,
            'supplier_id' => Supplier::withTrashed()->find($value)?->name ?? (string) $value,
            'depreciation_id' => Depreciation::withTrashed()->find($value)?->name ?? (string) $value,
            'purchase_date', 'expiration_date', 'termination_date' => substr((string) $value, 0, 10),
            default => is_scalar($value) ? (string) $value : json_encode($value),
        };
    }
}
