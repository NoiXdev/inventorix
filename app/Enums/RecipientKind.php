<?php

namespace App\Enums;

enum RecipientKind: string
{
    case INTERNAL = 'internal';
    case EXTERNAL = 'external';

    public function getLabel(): ?string
    {
        return __('enums.recipient_kind.'.$this->value);
    }
}
