<?php

// app/Support/Assets/AssetHistory.php

namespace App\Support\Assets;

use App\Models\Asset;
use App\Models\AssetModel;
use App\Models\Category;
use App\Models\CustomField;
use App\Models\Location;
use App\Models\StatusLabel;
use App\Models\Supplier;
use App\Models\User;
use App\Support\History\HistoryText;
use Illuminate\Support\Collection;
use Spatie\Activitylog\Models\Activity;

class AssetHistory
{
    /** @var array<string, string> field => key under history.field */
    private const LABELS = [
        'name' => 'name',
        'asset_tag' => 'asset_tag',
        'status_id' => 'status',
        'state' => 'status', // entries from before status labels replaced the fixed states
        'asset_type_id' => 'category', // entries from before assets took their category from the model
        'model_id' => 'model',
        'assignee_id' => 'assigned_to',
        'owner_id' => 'assigned_to', // entries from before the owner became the assignee
        'location_id' => 'location',
        'place_id' => 'location', // entries from before places became locations
        'rtd_location_id' => 'default_location',
        'supplier_id' => 'supplier',
        'serial' => 'serial',
        'serial_number' => 'serial', // entries from before the renames
        'purchase_date' => 'purchase_date',
        'buy_date' => 'purchase_date',
        'purchase_cost' => 'purchase_cost',
        'buy_price' => 'purchase_cost',
        'order_number' => 'order_number',
        'warranty_months' => 'warranty_months',
        'asset_eol_date' => 'eol_date',
        'eol_explicit' => 'eol_explicit',
        'depreciate' => 'depreciate',
        'physical' => 'physical',
        'requestable' => 'requestable',
        'byod' => 'byod',
        'archived' => 'archived',
        'notes' => 'notes',
        'expected_checkin' => 'expected_checkin',
        'last_audit_date' => 'last_audit',
        'next_audit_date' => 'next_audit',
        // Fields that were dropped; older entries still show them.
        'buy_type' => 'buy_type',
        'guarantee_end' => 'guarantee_end',
        'invoice' => 'invoice',
    ];

    /** @return array<int, array<string, mixed>> */
    public static function for(Asset $asset): array
    {
        // db_column => field, trashed fields included so older entries keep
        // their label.
        $custom = CustomField::withTrashed()->whereNotNull('db_column')->get()->keyBy('db_column');

        return Activity::query()
            ->where('subject_type', $asset->getMorphClass())
            ->where('subject_id', $asset->id)
            ->whereIn('event', ['created', 'updated', 'deleted', 'checked_out', 'checked_in', 'audited', 'accepted', 'declined'])
            ->with('causer')
            ->latest()
            ->latest('id')
            ->get()
            ->map(fn (Activity $a) => self::entry($a, $custom))
            ->all();
    }

    /**
     * @param  Collection<string, CustomField>  $custom
     * @return array<string, mixed>
     */
    private static function entry(Activity $a, Collection $custom): array
    {
        $new = (array) data_get($a->attribute_changes, 'attributes', []);
        $old = (array) data_get($a->attribute_changes, 'old', []);

        $changes = [];
        foreach ($new as $field => $value) {
            if (array_key_exists($field, self::LABELS)) {
                $changes[] = [
                    'field' => $field,
                    'label' => HistoryText::field(self::LABELS[$field]),
                    'old' => self::resolve($field, $old[$field] ?? null),
                    'new' => self::resolve($field, $value),
                ];
            } elseif ($customField = $custom->get($field)) {
                $changes[] = [
                    'field' => $field,
                    'label' => $customField->name,
                    'old' => self::resolveCustom($customField, $old[$field] ?? null),
                    'new' => self::resolveCustom($customField, $value),
                ];
            }
        }

        return [
            'id' => $a->id,
            'event' => $a->event,
            'event_label' => HistoryText::event($a),
            'note' => $a->getProperty('note'),
            'causer_name' => HistoryText::causer($a),
            'created_at' => optional($a->created_at)->toDateTimeString(),
            'changes' => $changes,
        ];
    }

    /** Encrypted values are only marked as changed, never shown. */
    private static function resolveCustom(CustomField $field, mixed $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        return $field->field_encrypted ? __('history.value.encrypted') : (string) $value;
    }

    private static function resolve(string $field, mixed $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        return match ($field) {
            'status_id' => StatusLabel::withTrashed()->find($value)?->name ?? HistoryText::removed(),
            'state' => StatusLabel::withTrashed()->where('system_key', $value)->value('name') ?? (string) $value,
            'buy_type' => match ((string) $value) {
                'once' => __('history.value.buy_type_once'),
                'abo' => __('history.value.buy_type_abo'),
                default => (string) $value,
            },
            'assignee_id' => Asset::assigneeNameFor(null, (string) $value) ?? HistoryText::removed(),
            'supplier_id' => Supplier::withTrashed()->find($value)?->name ?? HistoryText::removed(),
            'rtd_location_id' => Location::withTrashed()->find($value)?->name ?? HistoryText::removed(),
            'eol_explicit', 'depreciate', 'physical', 'requestable', 'byod', 'archived' => HistoryText::yesNo($value),
            'asset_type_id' => Category::withTrashed()->find($value)?->name ?? HistoryText::removed(),
            'model_id' => AssetModel::withTrashed()->find($value)?->name ?? HistoryText::removed(),
            'owner_id' => User::find($value)?->name ?? HistoryText::removed(),
            'location_id', 'place_id' => Location::withTrashed()->find($value)?->name ?? HistoryText::removed(),
            default => (string) $value,
        };
    }
}
