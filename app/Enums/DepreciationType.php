<?php

namespace App\Enums;

/** How a depreciation's `depreciation_min` floor value is expressed. */
enum DepreciationType: string
{
    case PERCENTAGE = 'percentage';
    case AMOUNT = 'amount';

    public function getLabel(): ?string
    {
        return __('enums.depreciation_type.'.$this->value);
    }
}
