<?php

namespace App\Jobs;

use App\Mail\HandoverSigned;
use App\Models\Handover;
use App\Support\Locale\Locales;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;

class GenerateHandoverPdf implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public int $backoff = 30;

    public function __construct(public string $handoverId) {}

    public function handle(): void
    {
        $handover = Handover::with(['assets.model', 'createdBy', 'recipientUser'])->findOrFail($this->handoverId);
        $disk = config('handover.disk');

        $signatureBytes = Storage::disk($disk)->get($handover->signature_path);

        if ($signatureBytes === null) {
            throw new \RuntimeException("Signature file missing: {$handover->signature_path}");
        }

        $signatureBase64 = base64_encode($signatureBytes);

        $pdf = Pdf::loadHTML(self::renderHtml($handover, $signatureBase64))->setPaper(
            config('handover.pdf.paper'),
            config('handover.pdf.orientation'),
        );

        $pdfPath = "handovers/{$handover->id}/handover.pdf";
        Storage::disk($disk)->put($pdfPath, $pdf->output());

        $handover->update(['pdf_path' => $pdfPath]);

        if ($handover->recipient_email) {
            Mail::to($handover->recipient_email)
                ->bcc(optional($handover->createdBy)->email)
                ->locale(self::locale($handover))
                ->send(new HandoverSigned($handover->id));

            $handover->update(['email_sent_at' => now()]);
        }
    }

    /**
     * The record's HTML in the language of the person it is for. Queue workers run
     * in APP_LOCALE, so the locale is always set explicitly, never inherited.
     */
    public static function renderHtml(Handover $handover, string $signatureBase64): string
    {
        return Locales::using(self::locale($handover), fn (): string => view('pdf.handover', [
            'handover' => $handover,
            'signatureBase64' => $signatureBase64,
            'companyName' => config('handover.company.name'),
        ])->render());
    }

    /** The recipient employee's language; external recipients get the default. */
    private static function locale(Handover $handover): string
    {
        return Locales::forUser($handover->recipientUser);
    }
}
