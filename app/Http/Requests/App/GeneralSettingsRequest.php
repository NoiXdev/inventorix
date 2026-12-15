<?php

namespace App\Http\Requests\App;

use App\Support\Locale\Locales;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class GeneralSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'app_name' => ['required', 'string', 'max:255'],
            'default_eula' => ['nullable', 'string', 'max:50000'],
            'default_locale' => ['required', Rule::in(Locales::SUPPORTED)],
        ];
    }
}
