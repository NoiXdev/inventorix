<?php

namespace App\Support\Import\Importers;

use App\Models\Location;
use App\Models\User;
use App\Support\Countries;
use App\Support\Import\ImportColumn;
use App\Support\Import\Importer;
use App\Support\Import\ImportResult;
use App\Support\Import\ImportsRows;
use App\Support\Import\RelatedRecords;
use App\Support\Import\RowImportException;

/**
 * Creates locations. Parents (by name) and managers (by e-mail) are linked in a second pass,
 * so a parent may come later in the file.
 */
class LocationImporter implements Importer
{
    use ImportsRows;

    public static function area(): string
    {
        return 'locations';
    }

    public function columns(): array
    {
        return [
            new ImportColumn('name', required: true, help: 'The same name under the same parent fails the row.'),
            new ImportColumn('parent', help: 'Name of the parent location; may be in the same file.'),
            new ImportColumn('address'),
            new ImportColumn('address2'),
            new ImportColumn('city'),
            new ImportColumn('state'),
            new ImportColumn('zip', help: 'Kept as text, leading zeros stay.'),
            new ImportColumn('country', help: 'Two-letter code, e.g. DE.'),
            new ImportColumn('phone'),
            new ImportColumn('currency', help: 'e.g. EUR.'),
            new ImportColumn('manager_email', help: 'E-mail of an existing user.'),
            new ImportColumn('notes'),
        ];
    }

    public function import(array $rows, User $actor, int $firstLine = 2): ImportResult
    {
        $result = new ImportResult;
        /** @var array<string, true> $seen "name|parent" keys of rows created in this file */
        $seen = [];
        /** @var list<string> $created */
        $created = [];
        /** @var list<array{line:int, id:string, parent:?string, manager:?string}> $pending */
        $pending = [];

        $this->eachRow($rows, $firstLine, $result, function (array $row, int $line) use (&$seen, &$created, &$pending): void {
            $name = RelatedRecords::text($row['name'] ?? null, 'name', 191);
            if ($name === null) {
                throw new RowImportException('Missing required value: name.');
            }
            $parent = RelatedRecords::text($row['parent'] ?? null, 'parent', 191);
            $key = mb_strtolower($name).'|'.mb_strtolower($parent ?? '');
            if (isset($seen[$key]) || $this->existsInDatabase($name, $parent, $created)) {
                throw new RowImportException($parent !== null
                    ? "A location named {$name} already exists (under {$parent} or without a parent)."
                    : "A location named {$name} already exists.");
            }

            $country = RelatedRecords::text($row['country'] ?? null, 'country', 191);
            if ($country !== null) {
                $country = strtoupper($country);
                if (! in_array($country, Countries::CODES, true)) {
                    throw new RowImportException("Unknown country code: {$country}");
                }
            }

            $location = Location::query()->create([
                'name' => $name,
                'address' => RelatedRecords::text($row['address'] ?? null, 'address', 191),
                'address2' => RelatedRecords::text($row['address2'] ?? null, 'address2', 191),
                'city' => RelatedRecords::text($row['city'] ?? null, 'city', 191),
                'state' => RelatedRecords::text($row['state'] ?? null, 'state', 191),
                'zip' => RelatedRecords::text($row['zip'] ?? null, 'zip', 10),
                'country' => $country,
                'phone' => RelatedRecords::text($row['phone'] ?? null, 'phone', 20),
                'currency' => RelatedRecords::text($row['currency'] ?? null, 'currency', 10),
                'notes' => RelatedRecords::text($row['notes'] ?? null, 'notes', 5000),
            ]);

            $seen[$key] = true;
            $created[] = $location->getKey();
            $pending[] = [
                'line' => $line, 'id' => $location->getKey(), 'parent' => $parent,
                'manager' => RelatedRecords::text($row['manager_email'] ?? null, 'manager_email', 255),
            ];
        });

        foreach ($pending as $p) {
            $this->link($p, $result, $created);
        }

        return $result;
    }

    /**
     * Whether a location of this name exists that was not created by this file (those are
     * tracked in memory: their parent is not linked yet) under a parent of that name, or, when
     * the row names a parent, with no parent: a row whose parent was not found or rejected
     * is stored without one, and a re-import must not create it again.
     *
     * @param  list<string>  $createdIds
     */
    private function existsInDatabase(string $name, ?string $parent, array $createdIds): bool
    {
        return Location::withTrashed()
            ->with('parent')
            ->whereRaw('LOWER(name) = ?', [mb_strtolower($name)])
            ->whereNotIn('id', $createdIds)
            ->get()
            ->contains(fn (Location $l) => mb_strtolower($l->parent?->name ?? '') === mb_strtolower($parent ?? '')
                || ($parent !== null && $l->parent_id === null));
    }

    /**
     * @param  array{line:int, id:string, parent:?string, manager:?string}  $p
     * @param  list<string>  $createdIds
     */
    private function link(array $p, ImportResult $result, array $createdIds): void
    {
        $updates = [];
        if ($p['parent'] !== null) {
            // A parent of this file wins over an older location of the same name.
            $parent = Location::query()
                ->whereIn('id', $createdIds)
                ->whereRaw('LOWER(name) = ?', [mb_strtolower($p['parent'])])
                ->orderBy('created_at')->first()
                ?? RelatedRecords::findByName(Location::class, $p['parent']);
            $location = Location::query()->find($p['id']);
            if ($parent === null) {
                $result->warn($p['line'], "parent {$p['parent']} not found, left empty");
            } elseif ($parent->getKey() === $p['id'] || in_array($parent->getKey(), $location->descendantIds(), true)) {
                $result->warn($p['line'], "parent {$p['parent']} would put the location inside itself, left empty");
            } else {
                $updates['parent_id'] = $parent->getKey();
            }
        }
        if ($p['manager'] !== null) {
            $manager = User::query()->whereRaw('LOWER(email) = ?', [mb_strtolower($p['manager'])])->first();
            if ($manager === null) {
                $result->warn($p['line'], "manager {$p['manager']} not found, left empty");
            } else {
                $updates['manager_id'] = $manager->getKey();
            }
        }
        if ($updates !== []) {
            Location::query()->whereKey($p['id'])->update($updates);
        }
    }
}
