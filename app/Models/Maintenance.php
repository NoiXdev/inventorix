<?php

namespace App\Models;

use App\Enums\MaintenanceType;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

#[Fillable(['asset_id', 'supplier_id', 'type', 'title', 'notes', 'start_date', 'completion_date', 'is_warranty', 'cost', 'created_by'])]
class Maintenance extends Model
{
    use HasFactory, HasUuids, LogsActivity;

    protected function casts(): array
    {
        return [
            'type' => MaintenanceType::class,
            'start_date' => 'date',
            'completion_date' => 'date',
            'is_warranty' => 'boolean',
            'cost' => 'decimal:2',
        ];
    }

    public function asset(): BelongsTo
    {
        return $this->belongsTo(Asset::class, 'asset_id')->withTrashed();
    }

    public function supplier(): BelongsTo
    {
        // Trashed suppliers included, so a row keeps naming its supplier.
        return $this->belongsTo(Supplier::class, 'supplier_id')->withTrashed();
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function isOpen(): bool
    {
        return $this->completion_date === null;
    }

    /** Days from start to completion, or to today while open; never negative. */
    public function durationDays(): int
    {
        $end = $this->completion_date ?? now()->startOfDay();

        return max(0, (int) $this->start_date->copy()->startOfDay()->diffInDays($end->copy()->startOfDay()));
    }

    /**
     * The row shape the maintenance tables share (asset page, overview).
     *
     * @return array<string, mixed>
     */
    public function toRow(bool $withAssetLink): array
    {
        return [
            'id' => $this->id,
            'asset_id' => $this->asset_id,
            'asset_name' => $this->asset?->name ?? $this->asset?->model?->name ?? $this->asset?->serial,
            'asset_tag' => $this->asset?->asset_tag,
            // A trashed asset has no page (404), so the row stays listed without a link.
            'asset_url' => $withAssetLink && ! $this->asset?->trashed() ? "/app/assets/{$this->asset_id}" : null,
            'type' => $this->type->value,
            'type_label' => $this->type->label(),
            'title' => $this->title,
            'notes' => $this->notes,
            'supplier_id' => $this->supplier_id,
            'supplier_name' => $this->supplier?->name,
            'start_date' => $this->start_date->format('Y-m-d'),
            'completion_date' => $this->completion_date?->format('Y-m-d'),
            'days' => $this->durationDays(),
            'is_warranty' => $this->is_warranty,
            'cost' => $this->cost,
            'status' => $this->isOpen() ? 'open' : 'completed',
        ];
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logOnly(['supplier_id', 'type', 'title', 'notes', 'start_date', 'completion_date', 'is_warranty', 'cost'])
            ->logOnlyDirty()
            ->dontLogEmptyChanges()
            ->useLogName('maintenance');
    }
}
