<?php

namespace App\Services;

use App\Exceptions\ComponentCheckoutException;
use App\Models\Asset;
use App\Models\Component;
use App\Models\ComponentAsset;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

/**
 * Installing components in assets and taking them out again (Snipe-IT's
 * component checkout): one row per component and asset holding a quantity,
 * only as many as are left, recorded in the component's history.
 */
class ComponentService
{
    /**
     * Install $qty units in the asset.
     *
     * @throws ComponentCheckoutException
     */
    public function checkOut(Component $component, Asset $asset, int $qty, ?string $note = null, ?CarbonInterface $at = null): ComponentAsset
    {
        if ($qty < 1) {
            throw new ComponentCheckoutException(__('common.errors.at_least_one_out'));
        }
        if ($asset->trashed()) {
            throw new ComponentCheckoutException(__('assets.errors.deleted'));
        }

        return DB::transaction(function () use ($component, $asset, $qty, $note, $at): ComponentAsset {
            // The row ComponentController::update locks too: two check-outs must not both take the last units.
            $locked = Component::query()->whereKey($component->id)->lockForUpdate()->first();
            if ($locked === null) {
                throw new ComponentCheckoutException(__('components.errors.deleted'));
            }
            // Lock order is component, then asset, then component_assets row; AssetController::destroy
            // (checkInAllFor) takes asset before component_assets, so the two never wait on each other in a cycle.
            $liveAsset = Asset::withTrashed()->whereKey($asset->id)->lockForUpdate()->first();
            if ($liveAsset === null || $liveAsset->trashed()) {
                throw new ComponentCheckoutException(__('assets.errors.deleted'));
            }
            $remaining = $locked->remaining();
            if ($remaining < $qty) {
                throw new ComponentCheckoutException($remaining === 0
                    ? __('components.errors.none_left')
                    : __('components.errors.only_left', ['count' => $remaining]));
            }

            $row = ComponentAsset::query()->where('component_id', $locked->id)->where('asset_id', $asset->id)
                ->lockForUpdate()->first()
                ?? new ComponentAsset(['assigned_qty' => 0]);
            $row->component_id = $locked->id;
            $row->asset_id = $asset->id;
            $row->assigned_qty += $qty;
            $row->checked_out_at ??= $at ?? now();
            if ($this->note($note) !== null) {
                $row->note = $this->note($note);
            }
            $row->save();

            $this->log($locked, 'checked_out', $asset, $qty, $note);

            return $row;
        });
    }

    /**
     * Take $qty units back out of the asset; the row goes when none is left in it.
     *
     * @throws ComponentCheckoutException
     */
    public function checkIn(ComponentAsset $row, int $qty, ?string $note = null): void
    {
        if ($qty < 1) {
            throw new ComponentCheckoutException(__('common.errors.at_least_one_in'));
        }

        DB::transaction(function () use ($row, $qty, $note): void {
            $locked = ComponentAsset::query()->whereKey($row->id)->lockForUpdate()->first();
            if ($locked === null) {
                throw new ComponentCheckoutException(__('components.errors.already_in'));
            }
            if ($qty > $locked->assigned_qty) {
                throw new ComponentCheckoutException(__('components.errors.only_installed', ['count' => $locked->assigned_qty]));
            }

            if ($qty === $locked->assigned_qty) {
                $locked->delete();
            } else {
                $locked->decrement('assigned_qty', $qty);
            }
            $this->log($locked->component, 'checked_in', $locked->asset, $qty, $note);
        });
    }

    /** Take everything out of an asset, e.g. before deleting it. @return int units */
    public function checkInAllFor(Asset $asset, ?string $note = null): int
    {
        return DB::transaction(function () use ($asset, $note): int {
            // Asset first, like checkOut, so a concurrent check-out and this never lock in opposite orders.
            Asset::withTrashed()->whereKey($asset->id)->lockForUpdate()->first();
            $units = 0;
            foreach (ComponentAsset::query()->where('asset_id', $asset->id)->pluck('id') as $id) {
                // Re-read under the lock: a row may have been checked in meanwhile.
                $row = ComponentAsset::query()->whereKey($id)->lockForUpdate()->first();
                if ($row === null) {
                    continue;
                }
                $units += $row->assigned_qty;
                $this->checkIn($row, $row->assigned_qty, $note);
            }

            return $units;
        });
    }

    private function log(Component $component, string $event, Asset $asset, int $qty, ?string $note): void
    {
        activity()
            ->performedOn($component)
            ->causedBy(auth()->user())
            ->event($event)
            ->withProperties(array_filter([
                'target' => ['type' => 'asset', 'id' => $asset->id, 'name' => $asset->displayName()],
                'qty' => $qty,
                'note' => $this->note($note),
            ], fn ($v) => $v !== null))
            ->log($event);
    }

    private function note(?string $note): ?string
    {
        return $note !== null && trim($note) !== '' ? $note : null;
    }
}
