<?php

namespace App\Support\Import;

use DateInterval;
use DateTimeInterface;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\ValidationException;
use OpenSpout\Reader\XLSX\Options;
use OpenSpout\Reader\XLSX\Reader;
use Throwable;

/**
 * Reads the first sheet of an .xlsx or a .csv (comma or semicolon, UTF-8 with or without
 * BOM) into rows keyed by column name. The first row is the header, matched by normalised
 * name in any order; unknown columns are ignored, blank rows skipped.
 */
final class SpreadsheetReader
{
    /** Key added to every row: its line number in the spreadsheet (header = 1), as a string. */
    public const LINE = '__line';

    /**
     * @param  list<ImportColumn>  $columns
     * @return list<array<string, string|DateTimeInterface|null>>
     *
     * @throws ValidationException on `file`: unreadable, a required column missing, too many rows
     */
    public static function read(UploadedFile $file, array $columns, int $maxRows = 2000): array
    {
        $extension = strtolower($file->getClientOriginalExtension());
        $lines = $extension === 'xlsx' ? self::xlsxLines($file->getRealPath()) : self::csvLines($file->getRealPath());

        $header = null;
        $map = [];
        $rows = [];
        foreach ($lines as $line => $cells) {
            if ($header === null) {
                $header = $cells;
                $map = self::mapHeader($header, $columns);

                continue;
            }
            $cells = array_map(self::cell(...), $cells);
            if (array_filter($cells, fn ($v) => $v !== null) === []) {
                continue;
            }
            if (count($rows) >= $maxRows) {
                self::reject("Too many rows (max {$maxRows}). Split the file into smaller ones.");
            }
            $row = array_fill_keys(array_map(fn (ImportColumn $c) => $c->name, $columns), null);
            foreach ($map as $index => $name) {
                $row[$name] = $cells[$index] ?? null;
            }
            $row[self::LINE] = (string) $line;
            $rows[] = $row;
        }

        if ($header === null) {
            self::mapHeader([], $columns); // an empty file still names its missing columns
        }

        return $rows;
    }

    /** The spreadsheet line of a row read by read(), or $fallback for rows built otherwise. */
    public static function lineOf(array $row, int $fallback): int
    {
        return isset($row[self::LINE]) ? (int) $row[self::LINE] : $fallback;
    }

    /** Trimmed, lowercase, runs of spaces and dashes as `_`, BOM removed. */
    public static function normalise(string $header): string
    {
        $header = ValueParser::trim(str_replace("\u{FEFF}", '', $header));

        return (string) preg_replace('/[\s\-]+/u', '_', mb_strtolower($header));
    }

    /**
     * Header position => canonical column name.
     *
     * @param  array<int, mixed>  $header
     * @param  list<ImportColumn>  $columns
     * @return array<int, string>
     */
    private static function mapHeader(array $header, array $columns): array
    {
        $names = [];
        foreach ($columns as $column) {
            foreach ([$column->name, ...$column->aliases] as $name) {
                $names[self::normalise($name)] ??= $column->name;
            }
        }

        $map = [];
        foreach ($header as $index => $cell) {
            $name = $names[self::normalise((string) self::cell($cell))] ?? null;
            if ($name !== null && ! in_array($name, $map, true)) {
                $map[$index] = $name;
            }
        }

        $missing = array_values(array_map(
            fn (ImportColumn $c) => $c->name,
            array_filter($columns, fn (ImportColumn $c) => $c->required && ! in_array($c->name, $map, true)),
        ));
        if ($missing !== []) {
            self::reject((count($missing) === 1 ? 'Missing required column: ' : 'Missing required columns: ').implode(', ', $missing).'.');
        }

        return $map;
    }

    /** A cell as text (numbers without a trailing `.0`), a date, or null when empty. */
    private static function cell(mixed $value): string|DateTimeInterface|null
    {
        return match (true) {
            $value === null => null,
            $value instanceof DateTimeInterface => $value,
            $value instanceof DateInterval => $value->format('%H:%I:%S'),
            is_bool($value) => $value ? '1' : '0',
            is_int($value) => (string) $value,
            is_float($value) => self::floatText($value),
            default => ($text = ValueParser::trim((string) $value)) === '' ? null : $text,
        };
    }

    private static function floatText(float $value): string
    {
        if (floor($value) === $value && abs($value) < 1e15) {
            return (string) (int) $value;
        }
        $text = (string) $value;

        return str_contains($text, 'E') ? rtrim(rtrim(sprintf('%.10F', $value), '0'), '.') : $text;
    }

    /** @return \Generator<int, array<int, mixed>> line number => cells */
    private static function xlsxLines(string $path): \Generator
    {
        $options = new Options;
        $options->SHOULD_PRESERVE_EMPTY_ROWS = true; // keeps line numbers true
        $reader = new Reader($options);
        $opened = false;
        try {
            $reader->open($path);
            $opened = true;
            foreach ($reader->getSheetIterator() as $sheet) {
                $line = 0;
                foreach ($sheet->getRowIterator() as $row) {
                    yield ++$line => $row->toArray();
                }
                break; // first sheet only
            }
        } catch (ValidationException $e) {
            throw $e;
        } catch (Throwable) {
            self::reject('The file could not be read. Upload an .xlsx or .csv file.');
        } finally {
            if ($opened) {
                $reader->close();
            }
        }
    }

    /** @return \Generator<int, array<int, mixed>> line number => cells */
    private static function csvLines(string $path): \Generator
    {
        $content = @file_get_contents($path);
        if ($content === false) {
            self::reject('The file could not be read. Upload an .xlsx or .csv file.');
        }
        if (str_starts_with($content, "\u{FEFF}")) {
            $content = substr($content, 3);
        } elseif (! mb_check_encoding($content, 'UTF-8')) {
            // "CSV" from older Excel versions is Windows-1252, not UTF-8.
            $content = mb_convert_encoding($content, 'UTF-8', 'Windows-1252');
        }

        $firstLine = strtok($content, "\r\n") ?: '';
        $delimiter = substr_count($firstLine, ';') > substr_count($firstLine, ',') ? ';' : ',';

        $handle = fopen('php://temp', 'r+');
        fwrite($handle, $content);
        rewind($handle);
        try {
            $line = 0;
            while (($cells = fgetcsv($handle, null, $delimiter, '"', '')) !== false) {
                yield ++$line => $cells === [null] ? [] : $cells;
            }
        } finally {
            fclose($handle);
        }
    }

    private static function reject(string $message): never
    {
        throw ValidationException::withMessages(['file' => $message]);
    }
}
