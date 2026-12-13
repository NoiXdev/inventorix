<?php

namespace App\Support\Import;

/**
 * One column an importer understands. The name is the canonical header (normalised:
 * lowercase, `_` for spaces and dashes); aliases are other headers that mean the same
 * column. Hidden columns are read but left out of the template and the dialog (e.g. the
 * columns of older exports).
 */
final class ImportColumn
{
    /** @param list<string> $aliases */
    public function __construct(
        public string $name,
        public bool $required = false,
        public string $help = '',
        public array $aliases = [],
        public bool $hidden = false,
    ) {}

    /** @return array{name:string, required:bool, help:string} */
    public function toArray(): array
    {
        return ['name' => $this->name, 'required' => $this->required, 'help' => $this->help];
    }
}
