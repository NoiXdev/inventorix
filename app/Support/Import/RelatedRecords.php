<?php

namespace App\Support\Import;

use Illuminate\Database\Eloquent\Model;

/** Lookups shared by importers: records referenced by name, found case-insensitively or created. */
final class RelatedRecords
{
    /**
     * The live record of $modelClass whose name equals $name (case-insensitive, trimmed), or
     * a new one created. $scope (column => value, e.g. `['category_type' => CategoryType::LICENSE]`)
     * narrows the lookup and is set on a created record; $attributes only on a created one.
     *
     * @template T of Model
     *
     * @param  class-string<T>  $modelClass
     * @param  array<string, mixed>  $scope
     * @param  array<string, mixed>  $attributes
     * @return T
     */
    public static function findOrCreateByName(string $modelClass, string $name, array $scope = [], array $attributes = []): Model
    {
        $name = ValueParser::trim($name);
        if ($name === '') {
            throw new RowImportException(__('imports.errors.missing'));
        }

        return self::findByName($modelClass, $name, $scope)
            ?? $modelClass::query()->create(['name' => $name, ...$scope, ...$attributes]);
    }

    /**
     * @template T of Model
     *
     * @param  class-string<T>  $modelClass
     * @param  array<string, mixed>  $scope
     * @return T|null
     */
    public static function findByName(string $modelClass, string $name, array $scope = []): ?Model
    {
        return $modelClass::query()
            ->where($scope)
            ->whereRaw('LOWER(name) = ?', [mb_strtolower(ValueParser::trim($name))])
            ->orderBy('created_at')
            ->first();
    }

    /** " (possibly a deleted record)" when $match is soft-deleted, else empty: for duplicate messages. */
    public static function deletedNote(?Model $match): string
    {
        return $match !== null && method_exists($match, 'trashed') && $match->trashed() ? ' '.__('imports.errors.deleted_note') : '';
    }

    /** Trimmed text of a cell that must fit $max characters; empty is null. */
    public static function text(mixed $value, string $label, int $max): ?string
    {
        $text = ValueParser::text($value);
        if ($text !== null && mb_strlen($text) > $max) {
            throw new RowImportException(__('imports.errors.too_long', ['column' => $label, 'max' => $max]));
        }

        return $text;
    }

    /** A whole number of $min..$max (inclusive); empty is null. */
    public static function integer(mixed $value, string $label, int $min, int $max): ?int
    {
        $number = ValueParser::integer($value, $label);
        if ($number !== null && ($number < $min || $number > $max)) {
            throw new RowImportException(__('imports.errors.between', ['column' => $label, 'min' => $min, 'max' => $max]));
        }

        return $number;
    }

    /** A cost with two places, 0 or more and within the column; empty is null. */
    public static function cost(mixed $value, string $label = 'purchase_cost'): ?string
    {
        $cost = ValueParser::decimal($value, $label);
        if ($cost !== null && (str_starts_with($cost, '-') || strlen(explode('.', $cost)[0]) > 18)) {
            throw new RowImportException(__('imports.errors.between', ['column' => $label, 'min' => 0, 'max' => '999999999999999999.99']));
        }

        return $cost;
    }
}
