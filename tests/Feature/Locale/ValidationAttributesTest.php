<?php

namespace Tests\Feature\Locale;

use Illuminate\Support\Facades\Validator;
use Tests\TestCase;

class ValidationAttributesTest extends TestCase
{
    /**
     * Every top-level rule key of an App form request (booleans and accepted fields aside)
     * has a display name in validation.attributes, so German messages never show a raw
     * snake_case field name. Reads the rules() source: rules depend on route and user.
     */
    public function test_every_form_request_field_has_an_attribute_name(): void
    {
        $attributes = trans('validation.attributes', [], 'de');
        $missing = [];

        foreach (glob(app_path('Http/Requests/App/*.php')) as $file) {
            if (! preg_match('/function rules\(\)[^{]*\{(.*?)\n    \}/s', file_get_contents($file), $body)) {
                continue;
            }
            preg_match_all("/^\s{12}'([a-z_.*]+)' => (.*)$/m", $body[1], $rules, PREG_SET_ORDER);
            foreach ($rules as [, $key, $rule]) {
                if (! preg_match("/'(boolean|accepted)'/", $rule) && ! isset($attributes[$key])) {
                    $missing[] = $key.' ('.basename($file).')';
                }
            }
        }

        $this->assertSame([], $missing, "Fields without validation.attributes entry:\n".implode("\n", $missing));
    }

    public function test_german_messages_use_the_attribute_names(): void
    {
        app()->setLocale('de');

        $errors = Validator::make(
            ['default_purchase_cost' => 'x', 'support_url' => 'nope', 'audit_warning_days' => 'x', 'checkout_at' => '2999-01-01'],
            ['default_purchase_cost' => 'numeric', 'support_url' => 'url', 'audit_warning_days' => 'integer', 'checkout_at' => 'date|before_or_equal:today'],
        )->errors();

        $this->assertSame('Standard-Kaufpreis muss eine Zahl sein.', $errors->first('default_purchase_cost'));
        $this->assertSame('Support-URL muss eine gültige URL sein.', $errors->first('support_url'));
        $this->assertSame('Audit-Vorwarnung (Tage) muss eine ganze Zahl sein.', $errors->first('audit_warning_days'));
        $this->assertSame('Ausgabedatum muss ein Datum vor oder gleich heute sein.', $errors->first('checkout_at'));
    }

    public function test_english_messages_are_unchanged(): void
    {
        app()->setLocale('en');

        $errors = Validator::make(
            ['default_purchase_cost' => 'x', 'checkout_at' => '2999-01-01'],
            ['default_purchase_cost' => 'numeric', 'checkout_at' => 'date|before_or_equal:today'],
        )->errors();

        $this->assertSame('The default purchase cost field must be a number.', $errors->first('default_purchase_cost'));
        $this->assertSame('The checkout at field must be a date before or equal to today.', $errors->first('checkout_at'));
    }
}
