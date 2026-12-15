<?php

namespace App\Reports;

use App\Enums\MaintenanceType;
use App\Models\Maintenance;
use App\Models\Supplier;
use App\Support\Locale\Formats;
use Illuminate\Database\Eloquent\Builder;

class MaintenanceHistoryReport extends AbstractReport
{
    public static function reportKey(): string
    {
        return 'maintenance_history';
    }

    public static function reportLabel(): string
    {
        return __('evaluation.reports.maintenance_history.label');
    }

    public static function reportDescription(): string
    {
        return __('evaluation.reports.maintenance_history.description');
    }

    public static function icon(): string
    {
        return 'Wrench';
    }

    public function filterConfig(): array
    {
        $s = 'evaluation.reports.maintenance_history.status';
        $f = 'evaluation.reports.maintenance_history.filter';

        return [
            ['key' => 'from', 'type' => 'date', 'label' => __("{$f}.from")],
            ['key' => 'to', 'type' => 'date', 'label' => __("{$f}.to")],
            [
                'key' => 'status', 'type' => 'select', 'nullable' => true,
                'label' => __("{$f}.status"),
                'options' => [
                    ['value' => 'open', 'label' => __("{$s}.open")],
                    ['value' => 'completed', 'label' => __("{$s}.completed")],
                ],
            ],
            [
                'key' => 'type', 'type' => 'select', 'nullable' => true,
                'label' => __("{$f}.type"),
                'options' => MaintenanceType::options(),
            ],
            [
                'key' => 'supplier', 'type' => 'select', 'nullable' => true,
                'label' => __("{$f}.supplier"),
                'options' => Supplier::query()->orderBy('name')->get()
                    ->map(fn (Supplier $s): array => ['value' => $s->id, 'label' => $s->name])->values()->all(),
            ],
        ];
    }

    public function reportQuery(): Builder
    {
        return Maintenance::query()
            ->with(['asset.assignee', 'asset.model', 'supplier'])
            ->when(
                ! empty($this->filters['from']),
                fn (Builder $query): Builder => $query->whereDate('start_date', '>=', $this->filters['from']),
            )
            ->when(
                ! empty($this->filters['to']),
                fn (Builder $query): Builder => $query->whereDate('start_date', '<=', $this->filters['to']),
            )
            ->when(
                ($this->filters['status'] ?? null) === 'open',
                fn (Builder $query): Builder => $query->whereNull('completion_date'),
            )
            ->when(
                ($this->filters['status'] ?? null) === 'completed',
                fn (Builder $query): Builder => $query->whereNotNull('completion_date'),
            )
            ->when(
                ! empty($this->filters['type']),
                fn (Builder $query): Builder => $query->where('type', $this->filters['type']),
            )
            ->when(
                ! empty($this->filters['supplier']),
                fn (Builder $query): Builder => $query->where('supplier_id', $this->filters['supplier']),
            )
            ->orderByDesc('start_date');
    }

    public function reportColumns(): array
    {
        $t = 'evaluation.reports.maintenance_history.columns';
        $s = 'evaluation.reports.maintenance_history.status';

        return [
            ReportColumn::make('asset', __("{$t}.asset"), fn (Maintenance $m): ?string => $m->asset?->name ?? $m->asset?->model?->name ?? $m->asset?->serial),
            ReportColumn::make('owner', __("{$t}.owner"), fn (Maintenance $m): ?string => $m->asset?->assigneeName()),
            ReportColumn::make('title', __("{$t}.title"), fn (Maintenance $m): ?string => $m->title),
            ReportColumn::make('type', __("{$t}.type"), fn (Maintenance $m): string => $m->type->label()),
            ReportColumn::make('supplier', __("{$t}.supplier"), fn (Maintenance $m): ?string => $m->supplier?->name),
            ReportColumn::make('start_date', __("{$t}.start_date"), fn (Maintenance $m): ?string => $m->start_date ? Formats::date($m->start_date) : null),
            ReportColumn::make('completion_date', __("{$t}.completion_date"), fn (Maintenance $m): ?string => $m->completion_date ? Formats::date($m->completion_date) : null),
            ReportColumn::make('warranty', __("{$t}.warranty"), fn (Maintenance $m): string => $m->is_warranty ? __('common.yes') : __('common.no')),
            ReportColumn::make('cost', __("{$t}.cost"), fn (Maintenance $m): ?string => $m->cost)->money(),
            ReportColumn::make('state', __("{$t}.state"), fn (Maintenance $m): string => $m->isOpen() ? __("{$s}.open") : __("{$s}.completed")),
        ];
    }
}
