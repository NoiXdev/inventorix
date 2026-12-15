<?php

namespace App\Support\Import;

use App\Models\Location;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/**
 * Location cells of an import: a plain name ("Lager") or a path whose segments are separated
 * by " / " or " › " ("Building A / Lager"). A cell that is the literal name of a location (live,
 * or one the file will create) is that name, even when it contains a separator. A path may start
 * at any level; it names the locations whose own name is the last segment and whose parents,
 * upwards, carry the other segments. A cell must name exactly one live location: a plain name
 * that matches several fails the row and asks for a path.
 */
final class LocationPath
{
    /**
     * How segments are written in a cell: a slash or "›" with whitespace (or the start or end of
     * the cell, or another separator) on both sides ("1/2" stays one name; "A /" and "A // B"
     * have an empty segment).
     */
    private const SPLIT = '/(?<=^|\s|[\/›])[\/›](?=$|\s|[\/›])/u';

    /** How a path is written back in messages. */
    public const SEPARATOR = ' / ';

    /**
     * The trimmed segments of a cell: the whole cell when it is the literal name of a live
     * location or of one of $names (lowercase names the file will create).
     *
     * @param  list<string>  $names
     * @return list<string>
     *
     * @throws RowImportException when a segment is empty or too long
     */
    public static function segments(string $cell, string $column = 'location', array $names = []): array
    {
        $cell = ValueParser::trim($cell);
        $segments = array_map(ValueParser::trim(...), preg_split(self::SPLIT, $cell) ?: []);
        if (count($segments) > 1 && (in_array(mb_strtolower($cell), $names, true)
            || Location::query()->whereRaw('LOWER(name) = ?', [mb_strtolower($cell)])->exists())) {
            $segments = [$cell];
        }
        foreach ($segments as $segment) {
            if ($segment === '') {
                throw new RowImportException(__('imports.errors.empty_segment', ['column' => $column]));
            }
            if (mb_strlen($segment) > 191) {
                throw new RowImportException(__('imports.errors.too_long', ['column' => $column, 'max' => 191]));
            }
        }

        return $segments;
    }

    /**
     * The live locations the segments name, oldest first.
     *
     * @param  list<string>  $segments
     * @return Collection<int, Location>
     */
    public static function matches(array $segments): Collection
    {
        $prefix = array_map(mb_strtolower(...), array_slice($segments, 0, -1));

        return Location::query()
            ->whereRaw('LOWER(name) = ?', [mb_strtolower((string) end($segments))])
            ->orderBy('created_at')
            ->get()
            ->filter(fn (Location $l) => $prefix === [] || array_slice(self::ancestorNames($l), -count($prefix)) === $prefix)
            ->values();
    }

    /**
     * The location a cell names, or null when none does.
     *
     * @throws RowImportException when it names more than one
     */
    public static function find(string $cell): ?Location
    {
        return self::findSegments(self::segments($cell));
    }

    /**
     * The location a cell names, or a new one: a plain name at the top level, a path under the
     * longest leading part that exists (missing segments created). The second value is a
     * warning for the row when something was created.
     *
     * @return array{0: Location, 1: string|null}
     *
     * @throws RowImportException when the cell (or the existing part of a path) is ambiguous
     */
    public static function findOrCreate(string $cell): array
    {
        $segments = self::segments($cell);
        if (($found = self::findSegments($segments)) !== null) {
            return [$found, null];
        }

        $parent = null;
        $existing = count($segments) - 1;
        for (; $existing > 0; $existing--) {
            if (($parent = self::findSegments(array_slice($segments, 0, $existing))) !== null) {
                break;
            }
        }

        $location = $parent;
        foreach (array_slice($segments, $existing) as $name) {
            $location = Location::query()->create(['name' => $name, 'parent_id' => $location?->getKey()]);
        }
        $created = implode(self::SEPARATOR, array_slice($segments, $existing));

        return [$location, $parent === null
            ? __('imports.warnings.location_created_top', ['location' => $created])
            : __('imports.warnings.location_created_under', ['location' => $created, 'parent' => implode(self::SEPARATOR, array_slice($segments, 0, $existing))])];
    }

    /**
     * "Location Lager is ambiguous (2 matches); write it as a path like 'Building A / Lager'."
     *
     * @param  list<string>  $segments
     * @param  Collection<int, Location>  $matches
     */
    public static function ambiguous(string $label, array $segments, Collection $matches, ?int $count = null): string
    {
        $count ??= $matches->count();
        $written = implode(self::SEPARATOR, $segments);

        // $label is 'Location', 'Parent' or 'parent': the capital marks the start of a sentence.
        $word = __('imports.path.'.strtolower($label));

        return __('imports.errors.ambiguous', [
            'label' => ctype_upper($label[0]) ? Str::ucfirst($word) : $word,
            'path' => $written,
            'count' => $count,
            'example' => self::example($segments, $matches),
        ]);
    }

    /**
     * A longer path naming one of $matches, as an example for messages.
     *
     * @param  list<string>  $segments
     * @param  Collection<int, Location>  $matches
     */
    private static function example(array $segments, Collection $matches): string
    {
        foreach ($matches as $match) {
            $names = [...self::ancestorNames($match, lowercase: false), $match->name];
            if (count($names) > count($segments)) {
                return implode(self::SEPARATOR, array_slice($names, -count($segments) - 1));
            }
        }

        return implode(self::SEPARATOR, [__('imports.path.example_root'), ...$segments]);
    }

    /** @param list<string> $segments */
    private static function findSegments(array $segments): ?Location
    {
        $matches = self::matches($segments);
        if ($matches->count() > 1) {
            throw new RowImportException(self::ambiguous('Location', $segments, $matches));
        }

        return $matches->first();
    }

    /**
     * Names of the parents of a location, top first (soft-deleted parents included: the
     * hierarchy as stored).
     *
     * @return list<string>
     */
    public static function ancestorNames(Location $location, bool $lowercase = true): array
    {
        $names = [];
        $seen = [$location->getKey() => true];
        for ($node = $location->parent; $node !== null && ! isset($seen[$node->getKey()]); $node = $node->parent) {
            $seen[$node->getKey()] = true;
            array_unshift($names, $lowercase ? mb_strtolower((string) $node->name) : (string) $node->name);
        }

        return $names;
    }
}
