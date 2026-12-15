<?php

namespace Tests\Feature\Locale;

use App\DataObjects\HandoverData;
use App\Enums\CategoryType;
use App\Enums\HandoverType;
use App\Enums\RecipientKind;
use App\Enums\SystemStatus;
use App\Mail\AlertsDigest;
use App\Mail\CheckinReminder;
use App\Mail\HandoverSigned;
use App\Mail\ItemCheckedOut;
use App\Mail\TestMail;
use App\Mail\WarrantyExpiryDigest;
use App\Models\Asset;
use App\Models\AssetModel;
use App\Models\Category;
use App\Models\StatusLabel;
use App\Models\User;
use App\Services\AlertService;
use App\Services\CheckoutService;
use App\Services\HandoverService;
use App\Settings\AlertSettings;
use App\Settings\GeneralSettings;
use App\Settings\WarrantySettings;
use App\Support\Locale\Locales;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Mail\Mailable;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class MailLocaleTest extends TestCase
{
    use RefreshDatabase;

    private function setDefault(string $locale): void
    {
        $settings = app(GeneralSettings::class);
        $settings->default_locale = $locale;
        $settings->save();
    }

    private function eulaAsset(): Asset
    {
        $category = Category::factory()->create(['category_type' => CategoryType::ASSET, 'eula_text' => 'Handle with care.']);
        $model = AssetModel::factory()->create(['category_id' => $category->id]);

        return Asset::factory()->unassigned()->create([
            'model_id' => $model->id,
            'name' => 'ThinkPad 7',
            'status_id' => StatusLabel::system(SystemStatus::STORAGE)->id,
        ]);
    }

    /** @template T of Mailable @param class-string<T> $class @return T */
    private function queued(string $class): Mailable
    {
        $found = null;
        Mail::assertQueued($class, function (Mailable $m) use (&$found) {
            $found = $m;

            return true;
        });

        return $found;
    }

    /** @template T of Mailable @param class-string<T> $class @return T */
    private function sent(string $class): Mailable
    {
        $found = null;
        Mail::assertSent($class, function (Mailable $m) use (&$found) {
            $found = $m;

            return true;
        });

        return $found;
    }

    public function test_checkout_mail_uses_recipient_locale(): void
    {
        Mail::fake();
        $this->setDefault('de');
        App::setLocale('de'); // the admin's request runs in German
        $user = User::factory()->create(['email' => 'ada@example.test', 'locale' => 'en']);

        app(CheckoutService::class)->checkOut($this->eulaAsset(), $user);

        $mail = $this->queued(ItemCheckedOut::class);
        $this->assertSame('en', $mail->locale);
        $mail->assertHasSubject(trans('acceptance.mail.checkout_subject', ['item' => 'ThinkPad 7'], 'en'));
        $mail->assertSeeInText(trans('acceptance.mail.outro', [], 'en'));
        $mail->assertDontSeeInText(trans('acceptance.mail.outro', [], 'de'));
    }

    public function test_mail_to_null_locale_user_uses_default(): void
    {
        Mail::fake();
        $this->setDefault('de');
        App::setLocale('en');
        $user = User::factory()->create(['email' => 'bob@example.test', 'locale' => null]);

        app(CheckoutService::class)->checkOut($this->eulaAsset(), $user);

        $mail = $this->queued(ItemCheckedOut::class);
        $this->assertSame('de', $mail->locale);
        $mail->assertHasSubject(trans('acceptance.mail.checkout_subject', ['item' => 'ThinkPad 7'], 'de'));
    }

    public function test_digest_to_plain_address_uses_default(): void
    {
        Mail::fake();
        $this->setDefault('de');
        App::setLocale('en'); // like the scheduler: APP_LOCALE, not the instance default
        $alerts = app(AlertSettings::class);
        $alerts->enabled = true;
        $alerts->recipients = ['it@example.test'];
        $alerts->save();
        $user = User::factory()->create();
        Asset::factory()->create(['assignee_type' => User::class, 'assignee_id' => $user->id, 'expected_checkin' => today()->subDays(3)]);

        $this->assertGreaterThan(0, app(AlertService::class)->sendDigest());

        $mail = $this->sent(AlertsDigest::class);
        $this->assertSame('de', $mail->locale);
        $mail->assertSeeInText(trans('alerts.digest.greeting', [], 'de'));
        $mail->assertSeeInText(today()->subDays(3)->format('d.m.Y'));
    }

    public function test_warranty_digest_command_uses_default(): void
    {
        Mail::fake();
        $this->setDefault('de');
        App::setLocale('en');
        $settings = app(WarrantySettings::class);
        $settings->enabled = true;
        $settings->recipients = ['it@example.test'];
        $settings->save();
        Asset::factory()->warrantyEndingOn(today()->addDays(5))->create();

        Artisan::call('warranty:scan-expiries');

        $mail = $this->sent(WarrantyExpiryDigest::class);
        $this->assertSame('de', $mail->locale);
        $mail->assertSeeInText(trans('warranty.mail.greeting', [], 'de'));
    }

    public function test_checkin_reminder_uses_recipient_locale(): void
    {
        Mail::fake();
        $this->setDefault('de');
        App::setLocale('de');
        $user = User::factory()->create(['email' => 'cy@example.test', 'locale' => 'en']);
        Asset::factory()->create(['assignee_type' => User::class, 'assignee_id' => $user->id, 'expected_checkin' => today()->subDays(2)]);

        $this->assertSame(1, app(AlertService::class)->sendReminders());

        $mail = $this->sent(CheckinReminder::class);
        $this->assertSame('en', $mail->locale);
        $mail->assertSeeInText(trans('alerts.reminder.intro', [], 'en'));
        $mail->assertSeeInText(today()->subDays(2)->format('d/m/Y'));
    }

    public function test_test_mail_uses_default(): void
    {
        Mail::fake();
        $this->setDefault('de');
        $admin = User::factory()->superuser()->create(['login_enabled' => true, 'locale' => 'en']);

        $this->actingAs($admin)->post('/app/settings/mail/test', [
            'default_mailer' => 'log', 'from_address' => 'a@b.de', 'from_name' => 'Ops', 'email' => 'probe@example.test',
        ])->assertRedirect();

        $mail = $this->sent(TestMail::class);
        $this->assertSame('de', $mail->locale);
        $mail->assertHasSubject(trans('settings.mail.test_mail.subject', [], 'de'));
    }

    public function test_handover_mail_uses_employee_locale(): void
    {
        Mail::fake();
        Storage::fake('local');
        $this->setDefault('de');
        App::setLocale('de');
        $recipient = User::factory()->create(['locale' => 'en']);
        $asset = Asset::factory()->unassigned()->create(['status_id' => StatusLabel::system(SystemStatus::STORAGE)->id]);

        app(HandoverService::class)->commit(new HandoverData(
            type: HandoverType::ISSUE,
            recipientKind: RecipientKind::INTERNAL,
            recipientUserId: $recipient->id,
            recipientName: 'Ada Lovelace',
            recipientEmail: 'ada@example.test',
            assetIds: [$asset->id],
            accessories: null,
            conditionNotes: null,
            termsText: 'Terms',
            signaturePngBase64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
            signatureIp: '127.0.0.1',
            signatureUserAgent: 'phpunit',
            createdById: User::factory()->create()->id,
        ));

        $mail = $this->sent(HandoverSigned::class);
        $this->assertSame('en', $mail->locale);
        $mail->assertHasSubject(trans('handover.mail.subject', ['type' => trans('enums.handover_type.issue', [], 'en')], 'en'));
    }

    public function test_password_reset_mail_uses_recipient_locale(): void
    {
        Notification::fake();
        $this->setDefault('en');
        $user = User::factory()->create(['email' => 'eve@example.test', 'locale' => 'de']);

        Password::sendResetLink(['email' => 'eve@example.test']);

        Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $n, array $channels, User $notifiable, ?string $locale) {
            $this->assertSame('de', $locale);
            $mail = Locales::using($locale, fn () => $n->toMail($notifiable));
            $this->assertSame('Passwort zurücksetzen', $mail->subject);

            return true;
        });
    }

    public function test_queued_mail_keeps_locale(): void
    {
        // No fake: the mail really goes through the (sync) queue and the array transport.
        $this->setDefault('de');
        App::setLocale('de');
        config(['mail.default' => 'array']);
        $user = User::factory()->create(['email' => 'dee@example.test', 'locale' => 'en']);

        app(CheckoutService::class)->checkOut($this->eulaAsset(), $user);

        $messages = app('mailer')->getSymfonyTransport()->messages();
        $this->assertCount(1, $messages);
        $message = $messages->first()->getOriginalMessage();
        $this->assertSame(trans('acceptance.mail.checkout_subject', ['item' => 'ThinkPad 7'], 'en'), $message->getSubject());
        $this->assertStringContainsString(trans('acceptance.mail.outro', [], 'en'), $message->getTextBody());
        $this->assertSame('de', App::getLocale(), 'the request locale is restored');
    }
}
