<?php

namespace App\Exceptions\Auth;

class EntraLoginDisabledException extends EntraAuthException
{
    public function getUserMessage(): string
    {
        return __('auth.entra.disabled');
    }
}
