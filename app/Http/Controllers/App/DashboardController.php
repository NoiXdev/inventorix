<?php

namespace App\Http\Controllers\App;

use App\Enums\AssetDue;
use App\Http\Controllers\Controller;
use App\Models\Asset;
use App\Models\Attachment;
use App\Models\Maintenance;
use App\Models\StatusLabel;
use App\Settings\AlertSettings;
use App\Support\Locale\Formats;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Reachable by every logged-in user; widgets whose data the user may not
     * view are left out of the props entirely.
     */
    public function index(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        // Nothing to manage: the employee's landing page is their own items.
        if (! in_array(true, $user->effectivePermissions(), true)) {
            return to_route('app.my-items');
        }

        $props = [];

        if ($user->can('assets.view')) {
            $props += $this->assetWidgets();
        }

        if ($user->can('maintenances.view')) {
            $props['openMaintenances'] = $this->openMaintenances($user->can('assets.view'));
        }

        return Inertia::render('dashboard', $props);
    }

    /** @return array<string, mixed> */
    private function assetWidgets(): array
    {
        $today = Carbon::now()->startOfDay();

        return [
            'stats' => ['assets' => Asset::query()->count()],
            'assetsByStatus' => $this->assetsByStatus(),
            // Due / overdue audits and check-ins, each linking to the filtered asset list.
            'due' => collect(AssetDue::cases())->mapWithKeys(fn (AssetDue $d) => [
                $d->value => $d->apply(Asset::query(), app(AlertSettings::class))->count(),
            ])->all(),
            'warranty' => [
                'expired' => $this->warrantyEndsBetween(null, $today->copy()->subDay())->count(),
                'soon_30' => $this->warrantyEndsBetween($today, $today->copy()->addDays(30))->count(),
                'soon_90' => $this->warrantyEndsBetween($today, $today->copy()->addDays(90))->count(),
            ],
            'latestDocuments' => Attachment::query()->where('type', 'document')->with('uploadedBy')->latest()->limit(10)->get()
                ->map(fn (Attachment $a) => [
                    'id' => $a->id,
                    'title' => $a->title ?: $a->original_name,
                    'category_label' => $a->category?->getLabel(),
                    'attached_to' => class_basename($a->attachable_type),
                    'uploaded_by' => optional($a->uploadedBy)->name,
                    'created_at' => Formats::dateTime($a->created_at) ?: null,
                    'url' => route('attachments.open', $a->id),
                ])->all(),
            'warrantyExpiring' => Asset::query()->withWarranty()->with('assignee', 'model')
                ->orderByRaw(Asset::warrantyEndSql())->limit(10)->get()
                ->map(fn (Asset $a) => [
                    'id' => $a->id,
                    'assignee' => $a->assigneeName(),
                    'model' => optional($a->model)->name,
                    'serial' => $a->serial,
                    'warranty_end' => Formats::date($a->warrantyEnd()),
                    'days_left' => (int) Carbon::now()->startOfDay()->diffInDays($a->warrantyEnd(), false),
                    'asset_url' => "/app/assets/{$a->id}",
                ])->all(),
        ];
    }

    /**
     * Live assets per status label, largest first (ties by name, ignoring case);
     * labels without assets are left out. A final "none" row counts live assets
     * whose status is missing or whose label has been deleted.
     *
     * @return array<int, array{id: string, name: string, type: string, count: int}>
     */
    private function assetsByStatus(): array
    {
        $rows = StatusLabel::query()->whereHas('assets')->withCount('assets')->get()
            ->sort(fn (StatusLabel $x, StatusLabel $y) => [$y->assets_count, mb_strtolower((string) $x->name)]
                <=> [$x->assets_count, mb_strtolower((string) $y->name)])
            ->map(fn (StatusLabel $s) => [
                'id' => $s->id,
                'name' => (string) $s->name,
                'type' => $s->type->value,
                'count' => (int) $s->assets_count,
            ])->values()->all();

        $withoutStatus = Asset::query()
            ->where(fn (Builder $q) => $q->whereNull('status_id')
                ->orWhereNotIn('status_id', StatusLabel::query()->select('id')))
            ->count();

        if ($withoutStatus > 0) {
            $rows[] = ['id' => 'none', 'name' => __('dashboard.no_status'), 'type' => 'none', 'count' => $withoutStatus];
        }

        return $rows;
    }

    /** @return array<int, array<string, mixed>> */
    private function openMaintenances(bool $withAssetLink): array
    {
        return Maintenance::query()->whereNull('completion_date')->with('asset.model')->orderByDesc('start_date')->limit(10)->get()
            ->map(fn (Maintenance $m) => [
                'id' => $m->id,
                'title' => $m->title,
                'type_label' => $m->type->label(),
                'model' => $m->asset?->model?->name,
                'serial' => $m->asset?->serial,
                'start_date' => Formats::date($m->start_date),
                'days_open' => $m->durationDays(),
                'asset_url' => $withAssetLink && ! $m->asset?->trashed() ? "/app/assets/{$m->asset_id}" : null,
            ])->all();
    }

    /** Assets whose warranty ends within the given days (inclusive; null = open). */
    private function warrantyEndsBetween(?Carbon $from, Carbon $to): Builder
    {
        $end = Asset::warrantyEndSql();

        return Asset::query()->withWarranty()
            ->when($from, fn (Builder $q) => $q->whereRaw("{$end} >= ?", [$from->toDateString()]))
            ->whereRaw("{$end} <= ?", [$to->toDateString()]);
    }
}
