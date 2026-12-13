<?php

namespace App\Support\Import;

use Closure;
use Illuminate\Support\Facades\DB;
use Throwable;

/** The row loop shared by importers: one transaction per row, failures collected by line. */
trait ImportsRows
{
    /** @var list<string> warnings of the row being imported; kept only when the row succeeds */
    private array $rowWarnings = [];

    /**
     * Runs $import for each row in its own transaction. A RowImportException (or any other
     * error, reported and shown as a generic message) rolls that row back and is recorded
     * against its spreadsheet line. Warnings added with rowWarning() are recorded only for
     * rows that were imported.
     *
     * @param  list<array<string, string|int|float|\DateTimeInterface|null>>  $rows
     * @param  Closure(array<string, string|int|float|\DateTimeInterface|null>, int): void  $import  receives the row and its line
     */
    protected function eachRow(array $rows, int $firstLine, ImportResult $result, Closure $import): void
    {
        foreach (array_values($rows) as $index => $row) {
            $line = SpreadsheetReader::lineOf($row, $firstLine + $index);
            unset($row[SpreadsheetReader::LINE]);
            $this->rowWarnings = [];
            try {
                DB::transaction(fn () => $import($row, $line));
                $result->imported++;
                foreach ($this->rowWarnings as $warning) {
                    $result->warn($line, $warning);
                }
            } catch (RowImportException $e) {
                $result->fail($line, $e->getMessage());
            } catch (Throwable $e) {
                report($e);
                $result->fail($line, 'Unexpected error in this row.');
            } finally {
                $this->rowWarnings = [];
            }
        }
    }

    /** A note on the row being imported, shown when the row is imported. */
    protected function rowWarning(string $message): void
    {
        $this->rowWarnings[] = $message;
    }

    /**
     * A second-pass step (linking a manager or parent) for a row that is already imported.
     * An unexpected error is reported and becomes a warning on that line instead of aborting
     * the import after other rows were committed.
     *
     * @param  Closure(): void  $link
     */
    protected function linkRow(int $line, ImportResult $result, Closure $link): void
    {
        try {
            DB::transaction($link);
        } catch (Throwable $e) {
            report($e);
            $result->warn($line, 'references could not be linked (unexpected error), left empty');
        }
    }

    /**
     * The id of the location a cell names (a name or a path like `Building A / Lager`), found
     * or created; a created one adds a warning on the row. Empty is null.
     */
    protected function locationId(mixed $value): ?string
    {
        $cell = RelatedRecords::text($value, 'location', 1000);
        if ($cell === null) {
            return null;
        }
        [$location, $warning] = LocationPath::findOrCreate($cell);
        if ($warning !== null) {
            $this->rowWarning($warning);
        }

        return $location->getKey();
    }
}
