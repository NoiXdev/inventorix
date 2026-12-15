<?php

namespace App\Enums;

enum CategoryType: string
{
    case ASSET = 'asset';
    case ACCESSORY = 'accessory';
    case CONSUMABLE = 'consumable';
    case COMPONENT = 'component';
    case LICENSE = 'license';

    public function getLabel(): ?string
    {
        return __('enums.category_type.'.$this->value);
    }
}
