<?php

use Spatie\LaravelSettings\Migrations\SettingsMigration;

return new class extends SettingsMigration
{
    public function up(): void
    {
        // The interface language for users without their own choice, guests without a usable
        // Accept-Language header, and mails to plain addresses.
        $this->migrator->add('general.default_locale', config('app.default_locale', 'de'));
    }
};
