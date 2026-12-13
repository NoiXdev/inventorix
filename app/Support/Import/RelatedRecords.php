<?php

namespace App\Support\Import;

use Illuminate\Database\Eloquent\Model;

/** Lookups shared by importers: records referenced by name, found case-insensitively or created. */
final class RelatedRecords
{
    /**
     * The live record of $modelClass whose name equals $name (case-insensitive, trimmed), or
     * a new one created with $attributes besides the name.
     *
     * @template T of Model
     *
     * @param  class-string<T>  $modelClass
     * @param  array<string, mixed>  $attributes
     * @return T
     */
    public static function findOrCreateByName(string $modelClass, string $name, array $attributes = []): Model
    {
        $name = ValueParser::trim($name);
        if ($name === '') {
            throw new RowImportException('Missing required value.');
        }

        return self::findByName($modelClass, $name)
            ?? $modelClass::query()->create(['name' => $name, ...$attributes]);
    }

    /**
     * @template T of Model
     *
     * @param  class-string<T>  $modelClass
     * @return T|null
     */
    public static function findByName(string $modelClass, string $name): ?Model
    {
        return $modelClass::query()
            ->whereRaw('LOWER(name) = ?', [mb_strtolower(ValueParser::trim($name))])
            ->orderBy('created_at')
            ->first();
    }

    /** Trimmed text of a cell that must fit $max characters; empty is null. */
    public static function text(mixed $value, string $label, int $max): ?string
    {
        $text = ValueParser::text($value);
        if ($text !== null && mb_strlen($text) > $max) {
            throw new RowImportException("{$label} is longer than {$max} characters.");
        }

        return $text;
    }
}
