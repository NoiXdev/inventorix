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
            'file.extensions' => 'Upload an .xlsx or .csv file.',
            'file.mimes' => 'Upload an .xlsx or .csv file.',
        ];
    }
}
