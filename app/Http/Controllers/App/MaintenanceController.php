<?php

namespace App\Http\Controllers\App;

use App\Enums\MaintenanceType;
use App\Http\Controllers\Controller;
use App\Http\Requests\App\MaintenanceRequest;
use App\Models\Asset;
use App\Models\Maintenance;
use App\Models\Supplier;
use App\Support\Table\TableQuery;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class MaintenanceController extends Controller
{
    /**
     * Options for the maintenance dialog. A row's own soft-deleted supplier is
     * not listed; the dialog adds it from the row.
     *
     * @return array{maintenanceTypeOptions: list<array{value: string, label: string}>, supplierOptions: list<array{value: string, label: string}>}
     */
    public static function formOptions(): array
    {
        return [
            'maintenanceTypeOptions' => MaintenanceType::options(),
            'supplierOptions' => Supplier::query()->orderBy('name')->get()
                ->map(fn (Supplier $s) => ['value' => $s->id, 'label' => $s->name])->values()->all(),
        ];
    }

    public function index(Request $request): Response
    {
        $user = $request->user();
        $filtered = $this->filteredQuery($request);

        $maintenances = TableQuery::for(
            (clone $filtered)
                ->with(['asset.model', 'supplier'])
                ->select('maintenances.*')
                ->selectSub(
                    // Same fallback order as Maintenance::toRow: name, model name, serial.
                    Asset::withTrashed()
                        ->selectRaw('COALESCE(assets.name, (select asset_models.name from asset_models where asset_models.id = assets.model_id and asset_models.deleted_at is null), assets.serial)')
                        ->whereColumn('assets.id', 'maintenances.asset_id'),
                    'asset_name',
                )
                ->selectSub(Supplier::withTrashed()->select('name')->whereColumn('suppliers.id', 'maintenances.supplier_id'), 'supplier_name'),
            $request,
        )
            ->sortable(['title', 'type', 'start_date', 'completion_date', 'cost', 'asset_name', 'supplier_name'])
            ->defaultSort('-start_date')
            ->tieBreakBy('maintenances.id')
            ->paginate();

        $withAssetLink = $user->can('assets.view');
        $maintenances->getCollection()->transform(fn (Maintenance $m) => $m->toRow($withAssetLink));

        $canCreate = $user->can('maintenances.create');

        return Inertia::render('maintenances/index', [
            'maintenances' => [
                'data' => $maintenances->items(),
                'meta' => [
                    'current_page' => $maintenances->currentPage(),
                    'last_page' => $maintenances->lastPage(),
                    'per_page' => $maintenances->perPage(),
                    'total' => $maintenances->total(),
                ],
            ],
            'totalCost' => number_format((float) (clone $filtered)->sum('cost'), 2, '.', ''),
            'filterOptions' => [
                'types' => MaintenanceType::options(),
                'suppliers' => Supplier::withTrashed()
                    ->where(fn (Builder $q) => $q->whereNull('deleted_at')
                        ->orWhereIn('id', Maintenance::query()->whereNotNull('supplier_id')->select('supplier_id')))
                    ->orderBy('name')->get(['id', 'name'])
                    ->map(fn (Supplier $s) => ['value' => $s->id, 'label' => $s->name])->all(),
            ],
            ...($canCreate || $user->can('maintenances.edit') ? self::formOptions() : []),
            'assetOptions' => Inertia::optional(fn () => $canCreate ? Asset::query()
                ->orderBy('name')->orderBy('asset_tag')->get(['id', 'name', 'asset_tag', 'serial'])
                ->map(fn (Asset $a) => ['value' => $a->id, 'label' => trim($a->displayName().($a->asset_tag && $a->name ? " ({$a->asset_tag})" : ''))])->all() : null),
        ]);
    }

    /** Maintenances with the overview's filters and search applied (no sorting, no selects). */
    private function filteredQuery(Request $request): Builder
    {
        $query = Maintenance::query();

        if (is_string($type = $request->input('filter.type')) && $type !== '') {
            $query->where('maintenances.type', $type);
        }
        if (is_string($supplier = $request->input('filter.supplier_id')) && $supplier !== '') {
            $query->where('maintenances.supplier_id', $supplier);
        }
        match ($request->input('filter.status')) {
            'open' => $query->whereNull('maintenances.completion_date'),
            'completed' => $query->whereNotNull('maintenances.completion_date'),
            default => null,
        };
        foreach (['start_from' => '>=', 'start_to' => '<='] as $key => $operator) {
            $date = $request->input("filter.{$key}");
            if (is_string($date) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) === 1) {
                $query->whereDate('maintenances.start_date', $operator, $date);
            }
        }

        $term = trim((string) $request->string('search', ''));
        if ($term !== '') {
            $like = '%'.str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $term).'%';
            $query->where(function (Builder $q) use ($like): void {
                $q->whereRaw('maintenances.title LIKE ? ESCAPE ?', [$like, '\\'])
                    ->orWhereIn('maintenances.asset_id', Asset::withTrashed()->select('id')->where(function (Builder $a) use ($like): void {
                        foreach (['name', 'asset_tag', 'serial'] as $column) {
                            $a->orWhereRaw("assets.{$column} LIKE ? ESCAPE ?", [$like, '\\']);
                        }
                    }));
            });
        }

        return $query;
    }

    public function store(MaintenanceRequest $request): RedirectResponse
    {
        Maintenance::create([...$request->validated(), 'created_by' => $request->user()->id]);

        return back()->with('success', __('maintenances.flash.created'));
    }

    public function update(MaintenanceRequest $request, Maintenance $maintenance): RedirectResponse
    {
        $maintenance->update($request->validated());

        return back()->with('success', __('maintenances.flash.updated'));
    }

    public function destroy(Maintenance $maintenance): RedirectResponse
    {
        $maintenance->delete();

        return back()->with('success', __('maintenances.flash.deleted'));
    }

    public function complete(Maintenance $maintenance): RedirectResponse
    {
        // Already completed: keep the recorded date.
        if (! $maintenance->isOpen()) {
            return back()->with('success', __('maintenances.flash.completed'));
        }

        $today = now()->startOfDay();

        if ($maintenance->start_date->gt($today)) {
            throw ValidationException::withMessages([
                'completion_date' => __('maintenances.errors.complete_before_start'),
            ]);
        }

        $maintenance->update(['completion_date' => $today]);

        return back()->with('success', __('maintenances.flash.completed'));
    }

    public function reopen(Maintenance $maintenance): RedirectResponse
    {
        $maintenance->update(['completion_date' => null]);

        return back()->with('success', __('maintenances.flash.reopened'));
    }
}
