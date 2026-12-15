<?php

namespace App\Support\Components;

use App\Models\Category;
use App\Models\Component;
use App\Models\Location;
use App\Models\Manufacturer;
use App\Models\Supplier;
use App\Support\History\HistoryText;
use Spatie\Activitylog\Models\Activity;

/** The history of a component: changes and check-outs / check-ins, newest first. */
class ComponentHistory
{
    /** field => key under history.field */
    private const LABELS = [
        'name' => 'name', 'category_id' => 'category', 'manufacturer_id' => 'manufacturer', 'model_number' => 'model_number',
        'serial' => 'serial_number', 'location_id' => 'location', 'supplier_id' => 'supplier', 'order_number' => 'order_number',
        'purchase_date' => 'purchase_date', 'purchase_cost' => 'purchase_cost', 'qty' => 'quantity',
        'min_amt' => 'min_quantity', 'notes' => 'notes',
    ];

    /** @var array<string, array<string, ?string>> field => id => name, per for() call */
    private static array $names = [];

    /** @return list<array<string, mixed>> */
    public static function for(Component $component): array
    {
        self::$names = [];

        return Activity::query()
            ->where('subject_type', $component->getMorphClass())
            ->where('subject_id', $component->id)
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
                $target = $a->getProperty('target');
                $qty = $a->getProperty('qty');
                $line = is_array($target)
                    ? __('history.target.asset', ['name' => $target['name'] ?? '—']).($qty > 1 ? " (×{$qty})" : '')
                    : null;

                return [
                    'id' => $a->id,
                    'event' => $a->event,
                    'event_label' => HistoryText::event($a),
                    'note' => trim(implode("\n", array_filter([$line, $a->getProperty('note')]))) ?: null,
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

        if (in_array($field, ['category_id', 'manufacturer_id', 'supplier_id', 'location_id'], true)) {
            return self::$names[$field][$value] ??= match ($field) {
                'category_id' => Category::withTrashed()->find($value)?->name,
                'manufacturer_id' => Manufacturer::withTrashed()->find($value)?->name,
                'supplier_id' => Supplier::withTrashed()->find($value)?->name,
                'location_id' => (self::$names['_paths'] ??= Location::paths(withTrashed: true)->all())[$value] ?? null,
            } ?? (string) $value;
        }

        return is_scalar($value) ? (string) $value : json_encode($value);
    }
}
