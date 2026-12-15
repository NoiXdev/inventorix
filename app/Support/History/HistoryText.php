<?php

namespace App\Support\History;

use Spatie\Activitylog\Models\Activity;

/**
 * Display texts for history entries, translated when the history is shown (the viewer's
 * language). Only labels built from event names, attribute names and fixed values come
 * from here; free text stored on an activity (notes, holder names, descriptions) is shown as stored.
 */
final class HistoryText
{
    private const EVENTS = ['created', 'updated', 'deleted', 'note', 'checked_out', 'checked_in', 'audited', 'accepted', 'declined'];

    /** The label of a field, by its key under history.field. */
    public static function field(string $key): string
    {
        return __('history.field.'.$key);
    }

    /** The label of an event; unknown events fall back to the event name or the stored description. */
    public static function event(Activity $activity): string
    {
        $event = $activity->event;
        if ($event !== null && in_array($event, self::EVENTS, true)) {
            return __('history.event.'.$event);
        }

        return $event ? ucfirst($event) : ($activity->description ?: '—');
    }

    public static function causer(Activity $activity): string
    {
        if ($activity->causer_id === null) {
            return __('history.causer.system');
        }
        $causer = $activity->causer;

        return $causer?->name ?? $causer?->email ?? __('history.causer.former');
    }

    /** Stored English prefixes of a check-out target ("User: Ada") => key under history.target. */
    private const TARGET_PREFIXES = ['User' => 'user', 'Location' => 'location', 'Asset' => 'asset', 'Former holder' => 'former_holder'];

    /**
     * A stored check-out target. Its English prefix ("User: ", "Location: ", …) is translated;
     * the rest (the holder's name) stays as stored. Anything else is returned unchanged.
     */
    public static function target(mixed $stored): ?string
    {
        if (! is_string($stored) || $stored === '') {
            return null;
        }
        if (preg_match('/^(User|Location|Asset|Former holder): (.*)$/s', $stored, $m) !== 1) {
            return $stored;
        }

        return __('history.target.'.self::TARGET_PREFIXES[$m[1]], ['name' => $m[2]]);
    }

    public static function yesNo(mixed $value): string
    {
        return $value ? __('common.yes') : __('common.no');
    }

    public static function removed(): string
    {
        return __('history.value.removed');
    }
}
