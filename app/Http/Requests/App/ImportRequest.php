<?php

namespace App\Http\Requests\App;

use Illuminate\Foundation\Http\FormRequest;

/** An import upload; the permissions are checked by the route (`can:import`, `can:import-area,area`). */
class ImportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['file' => ['required', 'file', 'max:10240', 'extensions:xlsx,csv,txt', 'mimes:xlsx,csv,txt,zip']];
    }

    public function messages(): array
    {
        return [
            'file.extensions' => __('imports.errors.file_type'),
            'file.mimes' => __('imports.errors.file_type'),
        ];
    }
}
