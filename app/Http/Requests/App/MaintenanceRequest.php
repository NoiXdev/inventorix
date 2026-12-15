<?php

namespace App\Http\Requests\App;

use App\Enums\MaintenanceType;
use App\Models\Maintenance;
use App\Models\Supplier;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class MaintenanceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        /** @var Maintenance|null $maintenance */
        $maintenance = $this->route('maintenance');
        $current = $maintenance?->supplier_id;

        return [
            // The asset is chosen on create only; an update never moves a maintenance.
            ...($maintenance === null ? ['asset_id' => ['required', 'uuid', Rule::exists('assets', 'id')->whereNull('deleted_at')]] : []),
            'type' => ['required', Rule::enum(MaintenanceType::class)],
            'title' => ['required', 'string', 'max:255'],
            // A soft-deleted supplier stays valid on the row that already has it.
            'supplier_id' => ['nullable', 'uuid', function (string $attribute, mixed $value, Closure $fail) use ($current): void {
                if ($value !== $current && ! Supplier::query()->whereKey($value)->exists()) {
                    $fail(__('maintenances.validation.supplier'));
                }
            }],
            'start_date' => ['required', 'date'],
            'completion_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'is_warranty' => ['boolean'],
            'cost' => ['nullable', 'numeric', 'min:0', 'max:99999999.99'],
            'notes' => ['nullable', 'string'],
        ];
    }
}
