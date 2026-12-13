<?php

namespace App\Support\Import;

use DateTimeInterface;

/**
 * Turns spreadsheet cell values into model values. Empty means "not set" (null), except
 * for booleans where empty is false. Unreadable values throw RowImportException.
 */
final class ValueParser
{
    private const TRUE = ['yes', 'ja', 'true', '1', 'x'];

    private const FALSE = ['no', 'nein', 'false', '0', ''];

    /** Y-m-d from `YYYY-MM-DD`, `DD.MM.YYYY` or an Excel date cell. */
    public static function date(mixed $value): ?string
    {
        if ($value instanceof DateTimeInterface) {
            return $value->format('Y-m-d');
        }
        $text = self::text($value);
        if ($text === null) {
            return null;
        }

        if (preg_match('/^(\d{4})-(\d{1,2})-(\d{1,2})$/', $text, $m)) {
            [$year, $month, $day] = [(int) $m[1], (int) $m[2], (int) $m[3]];
        } elseif (preg_match('/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/', $text, $m)) {
            [$day, $month, $year] = [(int) $m[1], (int) $m[2], (int) $m[3]];
        } else {
            throw new RowImportException("Invalid date: {$text}");
        }
        if (! checkdate($month, $day, $year)) {
            throw new RowImportException("Invalid date: {$text}");
        }

        return sprintf('%04d-%02d-%02d', $year, $month, $day);
    }

    /**
     * A decimal with two places. Of `.` and `,` the last one is the decimal separator
     * and the other a thousands separator (`1.234,50` and `1,234.50` are both 1234.50).
     */
    public static function decimal(mixed $value): ?string
    {
        if (is_int($value) || is_float($value)) {
            return number_format((float) $value, 2, '.', '');
        }
        $text = self::text($value);
        if ($text === null) {
            return null;
        }

        $normalised = str_replace([' ', "\u{A0}", "\u{202F}"], '', $text);
        // One separator followed by exactly three digits groups thousands (1.500, 1,234), unless the
        // leading group starts with 0 (0,500 is a half).
        if (preg_match('/^-?[1-9]\d{0,2}[.,]\d{3}$/', $normalised)) {
            $normalised = str_replace(['.', ','], '', $normalised);
        }
        $decimal = max((int) strrpos($normalised, '.'), (int) strrpos($normalised, ','));
        if (str_contains($normalised, '.') || str_contains($normalised, ',')) {
            $separator = $normalised[$decimal];
            $thousands = $separator === '.' ? ',' : '.';
            $normalised = str_replace($thousands, '', $normalised);
            $normalised = str_replace($separator, '.', $normalised);
        }
        if (! preg_match('/^-?\d+(\.\d+)?$/', $normalised)) {
            throw new RowImportException("Invalid number: {$text}");
        }

        return number_format((float) $normalised, 2, '.', '');
    }

    /** A whole number. */
    public static function integer(mixed $value): ?int
    {
        if (is_int($value)) {
            return $value;
        }
        if (is_float($value)) {
            if (floor($value) !== $value) {
                throw new RowImportException("Invalid whole number: {$value}");
            }

            return (int) $value;
        }
        $text = self::text($value);
        if ($text === null) {
            return null;
        }
        if (! preg_match('/^-?\d+$/', $text)) {
            throw new RowImportException("Invalid whole number: {$text}");
        }

        return (int) $text;
    }

    /** yes/no, ja/nein, true/false, 1/0, x/empty. */
    public static function boolean(mixed $value): bool
    {
        if (is_bool($value)) {
            return $value;
        }
        $word = mb_strtolower(self::text($value) ?? '');
        if (in_array($word, self::TRUE, true)) {
            return true;
        }
        if (in_array($word, self::FALSE, true)) {
            return false;
        }

        throw new RowImportException("Invalid yes/no value: {$word}");
    }

    /** Trimmed text; empty is null. */
    public static function text(mixed $value): ?string
    {
        if ($value === null) {
            return null;
        }
        if ($value instanceof DateTimeInterface) {
            return $value->format('Y-m-d');
        }
        if (is_bool($value)) {
            return $value ? '1' : '0';
        }
        $text = self::trim((string) $value);

        return $text === '' ? null : $text;
    }

    /** trim() that also removes non-breaking spaces (U+00A0). */
    public static function trim(string $value): string
    {
        return preg_replace('/^[\s\x{00A0}]+|[\s\x{00A0}]+$/u', '', $value) ?? trim($value);
    }
}
