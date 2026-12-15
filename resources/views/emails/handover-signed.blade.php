<p>{{ trans('handover.mail.intro', ['name' => $handover->recipient_name]) }}</p>

<p>{{ trans('handover.mail.body', ['date' => \App\Support\Locale\Formats::date($handover->signed_at)]) }}</p>

<ul>
@foreach($handover->assets as $asset)
    <li>{{ optional($asset->model)->name }} — {{ $asset->serial }}</li>
@endforeach
</ul>

<p>{{ trans('handover.mail.outro') }}</p>
