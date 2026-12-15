<?php

namespace App\Exceptions\Auth;

class EntraTenantMismatchException extends EntraAuthException
{
    public function getUserMessage(): string
    {
        return __('auth.entra.tenant_mismatch');
    }
}
