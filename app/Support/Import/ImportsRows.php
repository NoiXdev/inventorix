<?php

namespace App\Support\Import;

use Closure;
use Illuminate\Support\Facades\DB;
use Throwable;

/** The row loop shared by importers: one transaction per row, failures collected by line. */
trait ImportsRows
{
    /**
     * Runs $import for each row in its own transaction. A RowImportException (or any other
     * error, reported and shown as a generic message) rolls that row back and is recorded
     * against its spreadsheet line.
     *
     * @param  list<array<string, string|\DateTimeInterface|null>>  $rows
     * @param  Closure(array<string, string|\DateTimeInterface|null>, int): void  $import  receives the row and its line
     */
    protected function eachRow(array $rows, int $firstLine, ImportResult $result, Closure $import): void
    {
        foreach (array_values($rows) as $index => $row) {
            $line = SpreadsheetReader::lineOf($row, $firstLine + $index);
            unset($row[SpreadsheetReader::LINE]);
            try {
                DB::transaction(fn () => $import($row, $line));
                $result->imported++;
            } catch (RowImportException $e) {
                $result->fail($line, $e->getMessage());
            } catch (Throwable $e) {
                report($e);
                $result->fail($line, 'Unexpected error in this row.');
            }
        }
    }
}
