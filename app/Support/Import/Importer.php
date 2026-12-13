<?php

namespace App\Support\Import;

use App\Models\User;

/**
 * Creates the records of one area from spreadsheet rows. Each row runs in its own
 * transaction (see ImportsRows); a RowImportException fails that row only. References
 * between rows (a manager, a parent) are resolved after the row loop.
 */
interface Importer
{
    /** The area slug: the URL segment of the index page (`assets`, `users`, …). */
    public static function area(): string;

    /** @return list<ImportColumn> */
    public function columns(): array;

    /**
     * @param  list<array<string, string|int|float|\DateTimeInterface|null>>  $rows  keyed by column name (as SpreadsheetReader returns them)
     * @param  int  $firstLine  line number of $rows[0], used when a row carries no SpreadsheetReader::LINE
     */
    public function import(array $rows, User $actor, int $firstLine = 2): ImportResult;
}
