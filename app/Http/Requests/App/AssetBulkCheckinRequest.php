<?php

namespace App\Http\Requests\App;

use App\Support\Assets\BulkSelection;

/** The check-in form plus the selected assets. */
class AssetBulkCheckinRequest extends AssetCheckinRequest
{
    public function rules(): array
    {
        return [
            ...parent::rules(),
            ...BulkSelection::rules(),
        ];
    }

    public function messages(): array
    {
        return [
            'asset_ids.required' => __('assets.validation.select_checked_out'),
            'asset_ids.*.exists' => __('assets.validation.asset_gone'),
        ];
    }
}
