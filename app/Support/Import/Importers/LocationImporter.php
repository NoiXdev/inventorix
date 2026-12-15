<?php

namespace App\Support\Import\Importers;

use App\Models\Location;
use App\Models\User;
use App\Support\Countries;
use App\Support\Import\ImportColumn;
use App\Support\Import\Importer;
use App\Support\Import\ImportResult;
use App\Support\Import\ImportsRows;
use App\Support\Import\LocationPath;
use App\Support\Import\RelatedRecords;
use App\Support\Import\RowImportException;
use App\Support\Import\SpreadsheetReader;
use App\Support\Import\ValueParser;

/**
 * Creates locations. Parents (by name or by a path like "Building A / Lager") and managers (by
 * e-mail) are linked in a second pass, so a parent may come later in the file. A plain parent
 * name that would match more than one location (in the database or in this file) fails the
 * row: it has to be written as a path.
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
            new ImportColumn('name', required: true, help: __('imports.column_help.location_name')),
            new ImportColumn('parent', help: __('imports.column_help.location_parent')),
            new ImportColumn('address'),
            new ImportColumn('address2'),
            new ImportColumn('city'),
            new ImportColumn('state'),
            new ImportColumn('zip', help: __('imports.column_help.leading_zeros')),
            new ImportColumn('country', help: __('imports.column_help.country')),
            new ImportColumn('phone'),
            new ImportColumn('currency', help: __('imports.column_help.currency')),
            new ImportColumn('manager_email', help: __('imports.column_help.manager_existing')),
            new ImportColumn('notes'),
        ];
    }

    public function import(array $rows, User $actor, int $firstLine = 2): ImportResult
    {
        $result = new ImportResult;
        /** @var array<string, true> $seen keys (see key()) of rows created in this file */
        $seen = [];
        /** @var list<string> $created */
        $created = [];
        /** @var list<array{line:int, id:string, parent:?list<string>, manager:?string}> $pending */
        $pending = [];
        $names = self::names($rows);
        $planned = $this->planned($rows, $firstLine, $names);

        $this->eachRow($rows, $firstLine, $result, function (array $row, int $line) use (&$seen, &$created, &$pending, $planned, $names): void {
            $name = RelatedRecords::text($row['name'] ?? null, 'name', 191);
            if ($name === null) {
                throw new RowImportException(__('imports.errors.missing_in', ['column' => 'name']));
            }
            $parentCell = RelatedRecords::text($row['parent'] ?? null, 'parent', 1000);
            $parent = $parentCell === null ? null : LocationPath::segments($parentCell, 'parent', $names);
            $key = self::key($name, $parent);
            $inFile = isset($seen[$key]);
            if ($inFile || ($existing = $this->existingInDatabase($name, $parent, $created)) !== null) {
                $note = $inFile ? '' : RelatedRecords::deletedNote($existing);
                throw new RowImportException($parent !== null
                    ? __('imports.errors.location_exists_under', ['name' => $name, 'parent' => implode(LocationPath::SEPARATOR, $parent), 'note' => $note])
                    : __('imports.errors.location_exists', ['name' => $name, 'note' => $note]));
            }
            if ($parent !== null && count($parent) === 1) {
                $this->assertUnambiguousParent($parent[0], $line, $planned, $seen, $created);
            }

            $country = RelatedRecords::text($row['country'] ?? null, 'country', 191);
            if ($country !== null) {
                $country = strtoupper($country);
                if (! in_array($country, Countries::CODES, true)) {
                    throw new RowImportException(__('imports.errors.country', ['value' => $country]));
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
            if ($p['manager'] !== null) {
                $this->linkRow($p['line'], $result, fn () => $this->linkManager($p, $result));
            }
        }
        $this->linkParents(array_values(array_filter($pending, fn (array $p) => $p['parent'] !== null)), $result);

        usort($result->warnings, fn (array $a, array $b) => $a['row'] <=> $b['row']);

        return $result;
    }

    /**
     * The lowercase names of the rows of the file: a parent cell that is one of them is that
     * literal name, not a path.
     *
     * @return list<string>
     */
    private static function names(array $rows): array
    {
        $names = [];
        foreach ($rows as $row) {
            if (($name = ValueParser::text($row['name'] ?? null)) !== null) {
                $names[] = mb_strtolower($name);
            }
        }

        return $names;
    }

    /**
     * The name and parent cell of every row, by line, for the ambiguity check of parent names
     * that later rows of the file will create.
     *
     * @param  list<string>  $names
     * @return list<array{line:int, name:string, parent:?list<string>}>
     */
    private function planned(array $rows, int $firstLine, array $names): array
    {
        $planned = [];
        foreach (array_values($rows) as $index => $row) {
            $name = ValueParser::text($row['name'] ?? null);
            if ($name === null) {
                continue;
            }
            try {
                $parentCell = ValueParser::text($row['parent'] ?? null);
                $parent = $parentCell === null ? null : LocationPath::segments($parentCell, 'parent', $names);
            } catch (RowImportException) {
                continue; // that row fails on its own
            }
            $planned[] = ['line' => SpreadsheetReader::lineOf($row, $firstLine + $index), 'name' => $name, 'parent' => $parent];
        }

        return $planned;
    }

    /**
     * Fails the row when a plain parent name matches more than one location: live ones in the
     * database (which include rows of this file created so far) plus later rows of this file
     * that will be created (not duplicates of existing or earlier rows).
     *
     * @param  list<array{line:int, name:string, parent:?list<string>}>  $planned
     * @param  array<string, true>  $seen
     * @param  list<string>  $createdIds
     */
    private function assertUnambiguousParent(string $parent, int $line, array $planned, array $seen, array $createdIds): void
    {
        $matches = LocationPath::matches([$parent]);
        $later = [];
        foreach ($planned as $p) {
            if ($p['line'] <= $line || mb_strtolower($p['name']) !== mb_strtolower($parent)) {
                continue;
            }
            $key = self::key($p['name'], $p['parent']);
            if (isset($seen[$key]) || isset($later[$key]) || $this->existingInDatabase($p['name'], $p['parent'], $createdIds) !== null) {
                continue;
            }
            $later[$key] = true;
        }

        $count = $matches->count() + count($later);
        if ($count > 1) {
            throw new RowImportException(LocationPath::ambiguous('Parent', [$parent], $matches, $count));
        }
    }

    /**
     * The location of this name, not created by this file (those are tracked in memory: their
     * parent is not linked yet), that this row would duplicate: one under the parent the row
     * names (the path's last segments), or, when the row names a parent, one with no parent (a
     * row whose parent was not found or rejected is stored without one, and a re-import must
     * not create it again). Live ones first, soft-deleted ones (and their soft-deleted parents)
     * count too.
     *
     * @param  list<string>|null  $parent
     * @param  list<string>  $createdIds
     */
    private function existingInDatabase(string $name, ?array $parent, array $createdIds): ?Location
    {
        $prefix = array_map(mb_strtolower(...), $parent ?? []);

        return Location::withTrashed()
            ->with(['parent' => fn ($q) => $q->withTrashed()])
            ->whereRaw('LOWER(name) = ?', [mb_strtolower($name)])
            ->whereNotIn('id', $createdIds)
            ->get()
            ->filter(fn (Location $l) => $l->parent === null
                || ($prefix !== [] && array_slice(LocationPath::ancestorNames($l), -count($prefix)) === $prefix))
            ->sortBy(fn (Location $l) => $l->trashed() ? 1 : 0)
            ->first();
    }

    /** @param  list<string>|null  $parent */
    private static function key(string $name, ?array $parent): string
    {
        return mb_strtolower($name).'|'.implode("\x1F", array_map(mb_strtolower(...), $parent ?? []));
    }

    /** @param  array{line:int, id:string, parent:?list<string>, manager:?string}  $p */
    private function linkManager(array $p, ImportResult $result): void
    {
        $manager = User::query()->whereRaw('LOWER(email) = ?', [mb_strtolower((string) $p['manager'])])->first();
        if ($manager === null) {
            $result->warn($p['line'], __('imports.warnings.manager_not_found', ['email' => $p['manager']]));

            return;
        }
        Location::query()->findOrFail($p['id'])->update(['manager_id' => $manager->getKey()]);
    }

    /**
     * Links parents in rounds: a path may run through locations of this file whose own parent is
     * linked in the same pass, so one that names nothing yet is retried while others progress.
     * A link made in an early round saw only part of the hierarchy, so every link is checked
     * again against the final one (see recheckParents()).
     *
     * @param  list<array{line:int, id:string, parent:list<string>, manager:?string}>  $todo
     */
    private function linkParents(array $todo, ImportResult $result): void
    {
        $linked = [];
        do {
            $retry = [];
            foreach ($todo as $p) {
                $missing = false;
                $this->linkRow($p['line'], $result, function () use ($p, $result, &$missing, &$linked): void {
                    $written = implode(LocationPath::SEPARATOR, $p['parent']);
                    $matches = LocationPath::matches($p['parent']);
                    if ($matches->isEmpty()) {
                        $missing = true;

                        return;
                    }
                    if ($matches->count() > 1) {
                        $result->warn($p['line'], __('imports.warnings.left_empty', ['message' => rtrim(LocationPath::ambiguous('parent', $p['parent'], $matches), '.')]));

                        return;
                    }
                    $parent = $matches->first();
                    $location = Location::query()->findOrFail($p['id']);
                    if ($parent->getKey() === $p['id'] || in_array($parent->getKey(), $location->descendantIds(), true)) {
                        $result->warn($p['line'], __('imports.warnings.parent_inside_itself', ['parent' => $written]));

                        return;
                    }
                    $location->update(['parent_id' => $parent->getKey()]);
                    $linked[] = $p;
                });
                if ($missing) {
                    $retry[] = $p;
                }
            }
            $progress = count($retry) < count($todo);
            $todo = $retry;
        } while ($progress && $todo !== []);

        foreach ($todo as $p) {
            $result->warn($p['line'], __('imports.warnings.parent_not_found', ['parent' => implode(LocationPath::SEPARATOR, $p['parent'])]));
        }

        $this->recheckParents($linked, $result);
    }

    /**
     * Unlinks a row whose parent no longer names exactly the linked location in the final
     * hierarchy: a path like "Werk 1 / Lager" that was unique while another "Werk 1" was not
     * linked yet is ambiguous now. An unlinked row can break a path through it, so this repeats
     * until nothing changes.
     *
     * @param  list<array{line:int, id:string, parent:list<string>, manager:?string}>  $linked
     */
    private function recheckParents(array $linked, ImportResult $result): void
    {
        do {
            $kept = [];
            foreach ($linked as $p) {
                $location = Location::query()->find($p['id']);
                $matches = LocationPath::matches($p['parent']);
                if ($location === null || ($matches->count() === 1 && $matches->first()->getKey() === $location->parent_id)) {
                    $kept[] = $p;

                    continue;
                }
                $this->linkRow($p['line'], $result, function () use ($p, $location, $matches, $result): void {
                    $location->update(['parent_id' => null]);
                    $result->warn($p['line'], $matches->count() > 1
                        ? __('imports.warnings.left_empty', ['message' => rtrim(LocationPath::ambiguous('parent', $p['parent'], $matches), '.')])
                        : __('imports.warnings.parent_not_found', ['parent' => implode(LocationPath::SEPARATOR, $p['parent'])]));
                });
            }
            $changed = count($kept) < count($linked);
            $linked = $kept;
        } while ($changed && $linked !== []);
    }
}
