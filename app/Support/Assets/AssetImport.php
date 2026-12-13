<?php

namespace App\Support\Assets;

use App\Enums\CategoryType;
use App\Models\Asset;
use App\Models\AssetModel;
use App\Models\Category;
use App\Models\Manufacturer;
use App\Models\StatusLabel;
use App\Models\Supplier;
use App\Models\User;
use App\Support\Import\ImportColumn;
use App\Support\Import\Importer;
use App\Support\Import\ImportResult;
use App\Support\Import\ImportsRows;
use App\Support\Import\RelatedRecords;
use App\Support\Import\RowImportException;
use App\Support\Import\ValueParser;
use DateTimeInterface;
use Illuminate\Database\Eloquent\Model;

class AssetImport implements Importer
{
    use ImportsRows;

    /** Columns only older exports have; a row using them is converted by AssetCsv::fromLegacy(). */
    private const LEGACY_ONLY = ['owner', 'serial_number', 'buy_date', 'guarantee_end', 'buy_price', 'buy_type'];

    private const HELP = [
        'id' => 'Leave empty to create a new asset; an existing id fails the row.',
        'status' => 'A status label name, e.g. "Ready to deploy".',
        'category' => 'Set on a new model only.',
        'model' => 'Needs a manufacturer.',
        'location' => 'A name or a path like "Building A / Lager"; created at the top level when none matches.',
        'assigned_user' => 'Full name; a user is created when none matches.',
        'purchase_date' => 'YYYY-MM-DD or DD.MM.YYYY.',
        'warranty_months' => 'Whole months.',
        'tags' => 'Comma-separated.',
    ];

    private const ALIASES = ['status' => ['state'], 'category' => ['asset_type'], 'location' => ['place']];

    public static function area(): string
    {
        return 'assets';
    }

    public function columns(): array
    {
        return [
            ...array_map(fn (string $name) => new ImportColumn(
                $name,
                required: $name === 'status',
                help: self::HELP[$name] ?? '',
                aliases: self::ALIASES[$name] ?? [],
            ), AssetCsv::HEADERS),
            ...array_map(fn (string $name) => new ImportColumn($name, hidden: true), self::LEGACY_ONLY),
        ];
    }

    public function import(array $rows, User $actor, int $firstLine = 2): ImportResult
    {
        $result = new ImportResult;
        $this->eachRow($rows, $firstLine, $result, fn (array $row) => $this->importRow($this->normalise($row)));

        return $result;
    }

    /**
     * The row keyed by AssetCsv::HEADERS: text, or an int/float for xlsx number cells (kept
     * typed so a cost of 12.075 is not read as 12075). Values of the legacy-only columns
     * (converted by AssetCsv::fromLegacy) fill only current fields that are empty, so a
     * current column always wins.
     *
     * @param  array<string, string|int|float|DateTimeInterface|null>  $row
     * @return array<string, string|int|float>
     */
    private function normalise(array $row): array
    {
        $row = array_map(fn ($v) => is_int($v) || is_float($v) ? $v : (ValueParser::text($v) ?? ''), $row);
        $current = array_merge(array_fill_keys(AssetCsv::HEADERS, ''), array_intersect_key($row, array_flip(AssetCsv::HEADERS)));
        if (array_filter(array_intersect_key($row, array_flip(self::LEGACY_ONLY)), fn ($v) => $v !== '') === []) {
            return $current;
        }

        foreach (AssetCsv::fromLegacy($row) as $key => $value) {
            if ($current[$key] === '' && $value !== '') {
                $current[$key] = $value;
            }
        }

        return $current;
    }

    private function importRow(array $row): void
    {
        $get = fn (string $k): string => ValueParser::text($row[$k] ?? null) ?? '';

        $id = $get('id');
        $asset = new Asset;
        if ($id !== '') {
            if (($existing = Asset::withTrashed()->find($id)) !== null) {
                throw new RowImportException("An asset with id {$id} already exists".RelatedRecords::deletedNote($existing).'.');
            }
            $asset->{$asset->getKeyName()} = $id;
        }

        $asset->status_id = $this->resolveStatus($get('status'))->getKey();

        // manufacturer + model (model requires manufacturer)
        $modelName = $get('model');
        if ($modelName !== '') {
            $manufacturerName = $get('manufacturer');
            if ($manufacturerName === '') {
                throw new RowImportException('A model requires a manufacturer.');
            }
            $manufacturer = $this->firstOrCreateByName(Manufacturer::class, $manufacturerName);
            $model = AssetModel::query()
                ->where('manufacturer_id', $manufacturer->getKey())
                ->whereRaw('LOWER(name) = ?', [mb_strtolower($modelName)])
                ->first()
                ?? AssetModel::query()->create(['name' => $modelName, 'manufacturer_id' => $manufacturer->getKey()]);
            $asset->model_id = $model->getKey();

            // The category belongs to the model: it is set only on a model that
            // has none yet, never changed, so one file can't reshuffle others.
            if ($model->category_id === null && ($category = $get('category')) !== '') {
                $model->forceFill(['category_id' => $this->resolveCategory($category)->getKey()])->save();
            }
        }

        $asset->location_id = $this->locationId($row['location'] ?? null);
        if (($user = $get('assigned_user')) !== '') {
            $asset->assignTo($this->resolveOwner($user));
        }
        if (($supplier = $get('supplier')) !== '') {
            $asset->supplier_id = $this->firstOrCreateByName(Supplier::class, $supplier)->getKey();
        }

        $asset->name = $get('name') ?: null;
        if (($tag = $get('asset_tag')) !== '') {
            // Unique among live assets, like the form.
            if (Asset::query()->where('asset_tag', $tag)->exists()) {
                throw new RowImportException("An asset with tag {$tag} already exists.");
            }
            $asset->asset_tag = $tag;
        }
        $asset->serial = $get('serial') ?: null;
        $asset->purchase_date = ValueParser::date($get('purchase_date'), 'purchase_date');
        $asset->purchase_cost = $this->parseCost($row['purchase_cost'] ?? null);
        $asset->order_number = $get('order_number') ?: null;
        $asset->warranty_months = $this->parseMonths($row['warranty_months'] ?? null);
        $asset->notes = $get('notes') ?: null;

        $asset->save();

        $tags = collect(explode(',', $get('tags')))->map(fn ($t) => trim($t))->filter()->values()->all();
        if ($tags !== []) {
            $asset->syncTags($tags);
        }
    }

    /** A cost of 0 or more ("Invalid number in purchase_cost: -5." otherwise). */
    private function parseCost(mixed $value): ?string
    {
        $cost = ValueParser::decimal($value, 'purchase_cost');
        if ($cost !== null && (float) $cost < 0) {
            throw new RowImportException('Invalid number in purchase_cost: '.ValueParser::text($value).'.');
        }

        return $cost;
    }

    /** Whole months, 0 or more ("Invalid whole number in warranty_months: -1." otherwise). */
    private function parseMonths(mixed $value): ?int
    {
        $months = ValueParser::integer($value, 'warranty_months');
        if ($months !== null && $months < 0) {
            throw new RowImportException('Invalid whole number in warranty_months: '.ValueParser::text($value).'.');
        }

        return $months;
    }

    /**
     * A status label by name, or by its former state value ("in-use"), so
     * files exported before status labels existed still import. Unknown
     * statuses are an error rather than created: a status's type matters.
     */
    private function resolveStatus(string $value): StatusLabel
    {
        if ($value === '') {
            throw new RowImportException('Missing required value.');
        }

        return StatusLabel::query()->whereRaw('LOWER(name) = ?', [mb_strtolower($value)])->first()
            ?? StatusLabel::query()->where('system_key', $value)->first()
            ?? throw new RowImportException("Unknown status: {$value}.");
    }

    /** @param class-string<Model> $modelClass */
    private function firstOrCreateByName(string $modelClass, string $name, bool $required = false): Model
    {
        if ($name === '') {
            throw new RowImportException('Missing required value.');
        }

        return $modelClass::query()
            ->whereRaw('LOWER(name) = ?', [mb_strtolower($name)])
            ->first()
            ?? $modelClass::query()->create(['name' => $name]);
    }

    /**
     * Matches a live asset category by name, or creates one.
     */
    private function resolveCategory(string $name): Category
    {
        return Category::query()
            ->where('category_type', CategoryType::ASSET)
            ->whereRaw('LOWER(name) = ?', [mb_strtolower($name)])
            ->first()
            ?? Category::query()->create(['name' => $name, 'category_type' => CategoryType::ASSET]);
    }

    private function resolveOwner(string $name): User
    {
        $user = User::query()->whereRaw('LOWER(name) = ?', [mb_strtolower($name)])->first();
        if ($user) {
            return $user;
        }
        $parts = preg_split('/\s+/', $name, 2);
        $firstname = $parts[0] ?? $name;
        $lastname = ($parts[1] ?? '') !== '' ? $parts[1] : '-';

        return User::query()->create([
            'name' => $name, 'firstname' => $firstname, 'lastname' => $lastname,
            'login_enabled' => false,
        ]);
    }
}
