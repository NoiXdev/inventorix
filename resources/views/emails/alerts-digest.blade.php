<x-mail::message>
# {{ trans('alerts.digest.greeting') }}

@foreach ($sections as $key => $assets)
## {{ trans('alerts.digest.section.'.$key) }}

<x-mail::table>
| {{ trans('alerts.digest.col.asset') }} | {{ trans('alerts.digest.col.tag') }} | {{ trans('alerts.digest.col.assignee') }} | {{ trans('alerts.digest.col.location') }} | {{ trans('alerts.digest.col.date') }} |
| :--- | :--- | :--- | :--- | :--- |
@foreach ($assets as $asset)
| {{ str_replace('|', '\\|', $asset->displayName()) }} | {{ $asset->asset_tag ?? '—' }} | {{ str_replace('|', '\\|', $asset->assigneeName() ?? '—') }} | {{ str_replace('|', '\\|', $asset->location?->name ?? '—') }} | {{ \App\Support\Locale\Formats::date(str_starts_with($key, 'audit') ? $asset->next_audit_date : $asset->expected_checkin) }} |
@endforeach
</x-mail::table>

@endforeach
@foreach ($licenseSections as $key => $licenses)
## {{ trans('alerts.digest.section.'.$key) }}

@if ($key === 'acceptance_pending')
<x-mail::table>
| {{ trans('alerts.digest.col.item') }} | {{ trans('alerts.digest.col.assignee') }} | {{ trans('alerts.digest.col.sent') }} |
| :--- | :--- | :--- |
@foreach ($licenses as $acceptance)
| {{ str_replace('|', '\\|', $acceptance->item_name) }} | {{ str_replace('|', '\\|', $acceptance->user?->name ?? '—') }} | {{ \App\Support\Locale\Formats::date($acceptance->reminded_at ?? $acceptance->sent_at) ?: '—' }} |
@endforeach
</x-mail::table>

@continue
@endif
@if ($key === 'offboarding_due')
<x-mail::table>
| {{ trans('alerts.digest.col.user') }} | {{ trans('alerts.digest.col.end_date') }} | {{ trans('alerts.digest.col.assets') }} | {{ trans('alerts.digest.col.seats_held') }} | {{ trans('alerts.digest.col.accessories') }} |
| :--- | :--- | :--- | :--- | :--- |
@foreach ($licenses as $leaving)
| [{{ str_replace(['|', '[', ']'], ['\\|', '\\[', '\\]'], ($leaving->name ?? $leaving->email ?? '—')) }}]({{ route('app.users.offboard', $leaving) }}) | {{ \App\Support\Locale\Formats::date($leaving->end_date) }} | {{ $leaving->assets_count }} | {{ $leaving->seats_count }} | {{ $leaving->accessories_count }} |
@endforeach
</x-mail::table>

@continue
@endif
@if (in_array($key, ['accessory_low', 'component_low', 'consumable_low'], true))
<x-mail::table>
| {{ trans('alerts.digest.col.'.explode('_', $key)[0]) }} | {{ trans('alerts.digest.col.remaining') }} |
| :--- | :--- |
@foreach ($licenses as $accessory)
| {{ str_replace('|', '\\|', (string) $accessory->name) }} | {{ $accessory->remaining() }} / {{ $accessory->qty }} ({{ trans('alerts.digest.min', ['amount' => $accessory->min_amt]) }}) |
@endforeach
</x-mail::table>

@continue
@endif

<x-mail::table>
| {{ trans('alerts.digest.col.license') }} | {{ trans('alerts.digest.col.seats') }} | {{ trans('alerts.digest.col.expires') }} |
| :--- | :--- | :--- |
@foreach ($licenses as $license)
| {{ str_replace('|', '\\|', $license->name) }} | {{ $key === 'license_low' ? $license->free_seats_count.' / '.$license->seats.' ('.trans('alerts.digest.min', ['amount' => $license->min_amt]).')' : $license->seats }} | {{ \App\Support\Locale\Formats::date($license->expiration_date) ?: '—' }} |
@endforeach
</x-mail::table>

@endforeach
{{ trans('alerts.digest.outro') }}
</x-mail::message>
