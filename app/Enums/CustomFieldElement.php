<?php

namespace App\Enums;

enum CustomFieldElement: string
{
    case TEXT = 'text';
    case SELECT = 'select';
    case TEXTAREA = 'textarea';
    case MARKDOWN_TEXT = 'markdown_text';
    case CHECKBOX = 'checkbox';
    case RADIO = 'radio';
    case DATE_PICKER = 'date_picker';
    case DATETIME_PICKER = 'datetime_picker';

    public function getLabel(): ?string
    {
        return __('enums.custom_field_element.'.$this->value);
    }
}
