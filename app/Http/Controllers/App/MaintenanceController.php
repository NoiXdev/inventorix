<?php

namespace App\Http\Controllers\App;

use App\Enums\MaintenanceType;
use App\Http\Controllers\Controller;
use App\Http\Requests\App\MaintenanceRequest;
use App\Models\Maintenance;
use App\Models\Supplier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Validation\ValidationException;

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

    public function store(MaintenanceRequest $request): RedirectResponse
    {
        Maintenance::create([...$request->validated(), 'created_by' => $request->user()->id]);

        return back()->with('success', 'Maintenance created.');
    }

    public function update(MaintenanceRequest $request, Maintenance $maintenance): RedirectResponse
    {
        $maintenance->update($request->validated());

        return back()->with('success', 'Maintenance updated.');
    }

    public function destroy(Maintenance $maintenance): RedirectResponse
    {
        $maintenance->delete();

        return back()->with('success', 'Maintenance deleted.');
    }

    public function complete(Maintenance $maintenance): RedirectResponse
    {
        // Already completed: keep the recorded date.
        if (! $maintenance->isOpen()) {
            return back()->with('success', 'Maintenance completed.');
        }

        $today = now()->startOfDay();

        if ($maintenance->start_date->gt($today)) {
            throw ValidationException::withMessages([
                'completion_date' => 'A maintenance cannot be completed before its start date.',
            ]);
        }

        $maintenance->update(['completion_date' => $today]);

        return back()->with('success', 'Maintenance completed.');
    }

    public function reopen(Maintenance $maintenance): RedirectResponse
    {
        $maintenance->update(['completion_date' => null]);

        return back()->with('success', 'Maintenance reopened.');
    }
}
