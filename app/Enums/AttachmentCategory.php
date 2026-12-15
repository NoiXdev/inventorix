<?php

namespace App\Enums;

enum AttachmentCategory: string
{
    case RECHNUNG = 'rechnung';
    case FOTO = 'foto';
    case VIDEO = 'video';
    case DOKUMENT = 'dokument';
    case SONSTIGES = 'sonstiges';

    public function getLabel(): ?string
    {
        return __('enums.attachment_category.'.$this->value);
    }
}
