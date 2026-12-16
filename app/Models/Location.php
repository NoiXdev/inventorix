<?php

namespace App\Models;

use App\Concerns\Creator;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Collection;

// image is set by the controller from an upload, never mass-assigned:
// accepting it as input would let a client point the row at any stored file.
#[Fillable(['name', 'address', 'address2', 'city', 'state', 'country', 'zip', 'phone', 'fax', 'parent_id', 'currency', 'ldap_ou', 'manager_id', 'notes'])]
class Location extends Model
{
    use Creator, HasFactory, HasUuids, SoftDeletes;

    /** Separator between the names in a location's path. */
    public const PATH_SEPARATOR = ' › ';

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id')->withTrashed();
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id');
    }

    public function manager(): BelongsTo
    {
        return $this->belongsTo(User::class, 'manager_id');
    }

    public function assets(): HasMany
    {
        return $this->hasMany(Asset::class, 'location_id');
    }

    /**
     * Ids of every location below this one, at any depth. Trashed ones are
     * included: restoring one must not be able to close a cycle.
     *
     * @return list<string>
     */
    public function descendantIds(): array
    {
        $found = [];
        $level = [$this->getKey()];

        while ($level !== []) {
            $level = self::withTrashed()->whereIn('parent_id', $level)->whereNotIn('id', $found)->pluck('id')->all();
            array_push($found, ...$level);
        }

        return $found;
    }

    /**
     * Every location's full path ("HQ › Floor 2 › Room 201"), keyed by id,
     * built from one query.
     *
     * @return Collection<string, string>
     */
    public static function paths(bool $withTrashed = false): Collection
    {
        $all = ($withTrashed ? self::withTrashed() : self::query())->get(['id', 'name', 'parent_id'])->keyBy('id');

        return $all->map(function (Location $location) use ($all) {
            $names = [];
            $seen = [];
            for ($node = $location; $node && ! isset($seen[$node->id]); $node = $all->get($node->parent_id)) {
                $seen[$node->id] = true;
                array_unshift($names, $node->name ?? '—');
            }

            return implode(self::PATH_SEPARATOR, $names);
        });
    }

    /**
     * Every live location in list order (each parent followed by its children, names sorted
     * naturally within a level), keyed by id with its nesting depth. A location whose parent is
     * trashed or missing, or that sits in a cycle, starts a new top level.
     *
     * @return Collection<string, int> id => depth, in tree order
     */
    public static function treeOrder(): Collection
    {
        $all = self::query()->get(['id', 'name', 'parent_id']);
        $byParent = $all->groupBy(fn (Location $l) => $all->contains('id', $l->parent_id) ? $l->parent_id : '');
        $sorted = fn (Collection $nodes) => $nodes->sort(fn (Location $a, Location $b) => strnatcasecmp($a->name ?? '', $b->name ?? ''));

        $order = collect();
        $walk = function (Location $node, int $depth) use (&$walk, &$order, $byParent, $sorted): void {
            if ($order->has($node->id)) {
                return;
            }
            $order->put($node->id, $depth);
            foreach ($sorted($byParent->get($node->id, collect())) as $child) {
                $walk($child, $depth + 1);
            }
        };

        foreach ($sorted($byParent->get('', collect())) as $root) {
            $walk($root, 0);
        }
        // Cycles have no root: list what is left as top-level entries.
        foreach ($sorted($all->reject(fn (Location $l) => $order->has($l->id))) as $rest) {
            $walk($rest, 0);
        }

        return $order;
    }

    /** @return list<array{value: string, label: string}> sorted by path */
    public static function options(?string $except = null): array
    {
        return self::paths()
            ->except($except ?? [])
            ->sort(fn (string $a, string $b) => strnatcasecmp($a, $b))
            ->map(fn (string $path, string $id) => ['value' => $id, 'label' => $path])
            ->values()
            ->all();
    }

    public function accessories(): HasMany
    {
        return $this->hasMany(Accessory::class, 'location_id');
    }
}
