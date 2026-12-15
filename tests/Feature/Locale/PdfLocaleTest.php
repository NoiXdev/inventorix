<?php

namespace Tests\Feature\Locale;

use App\Enums\HandoverType;
use App\Enums\RecipientKind;
use App\Jobs\GenerateHandoverPdf;
use App\Models\Handover;
use App\Models\User;
use App\Settings\GeneralSettings;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\App;
use Tests\TestCase;

class PdfLocaleTest extends TestCase
{
    use RefreshDatabase;

    private function setDefault(string $locale): void
    {
        $settings = app(GeneralSettings::class);
        $settings->default_locale = $locale;
        $settings->save();
    }

    private function handover(?User $recipient): Handover
    {
        return Handover::query()->forceCreate([
            'type' => HandoverType::LEND,
            'recipient_kind' => $recipient ? RecipientKind::INTERNAL : RecipientKind::EXTERNAL,
            'recipient_user_id' => $recipient?->id,
            'recipient_name' => 'Ada Lovelace',
            'terms_text' => 'Terms',
            'signature_path' => 'x.png',
            'signed_at' => '2026-12-15 09:30:00',
            'created_by' => User::factory()->create()->id,
        ]);
    }

    public function test_handover_pdf_rendered_in_employee_locale(): void
    {
        $this->setDefault('de');
        App::setLocale('de');
        $handover = $this->handover(User::factory()->create(['locale' => 'en']));

        $html = GenerateHandoverPdf::renderHtml($handover, 'AAAA');

        $this->assertStringContainsString(trans('handover.pdf.title', [], 'en'), $html);
        $this->assertStringContainsString(trans('enums.handover_type.lend', [], 'en'), $html);
        $this->assertStringContainsString(trans('handover.pdf.model', [], 'en'), $html);
        $this->assertStringContainsString('15/12/2026', $html);
        $this->assertStringNotContainsString(trans('handover.pdf.title', [], 'de'), $html);
        $this->assertSame('de', App::getLocale(), 'the ambient locale is restored');
    }

    public function test_external_recipient_pdf_uses_default_not_ambient_locale(): void
    {
        $this->setDefault('de');
        App::setLocale('en'); // queue worker: APP_LOCALE
        $handover = $this->handover(null);

        $html = GenerateHandoverPdf::renderHtml($handover, 'AAAA');

        $this->assertStringContainsString(trans('handover.pdf.title', [], 'de'), $html);
        $this->assertStringContainsString('15.12.2026', $html);
    }
}
