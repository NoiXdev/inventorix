<?php

namespace App\Exceptions\Auth;

class EntraUserNotProvisionedException extends EntraAuthException
{
    public function getUserMessage(): string
    {
        return __('auth.entra.not_provisioned');
    }
}
