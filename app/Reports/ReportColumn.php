<?php

namespace App\Reports;

use App\Support\Locale\Formats;
use Closure;

class ReportColumn
{
    public function __construct(
        public string $key,
        public string $label,
        public Closure $value,
        public bool $money = false,
    ) {}

    public static function make(string $key, string $label, Closure $value): self
    {
        return new self($key, $label, $value);
    }

    /** An amount: shown localized on the web page and in PDFs, kept numeric in xlsx/csv exports. */
    public function money(): self
    {
        $this->money = true;

        return $this;
    }

    public function resolve(object $record): mixed
    {
        return ($this->value)($record);
    }

    /** A resolved value as shown on the web page and in PDFs. */
    public function display(mixed $value): mixed
    {
        return $this->money && $value !== null && $value !== '' ? Formats::money($value) : $value;
    }
}
