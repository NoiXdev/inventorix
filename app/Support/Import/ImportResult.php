<?php

namespace App\Support\Import;

/** What an import did: rows created, rows that failed, and notes on rows that were kept. */
final class ImportResult
{
    public int $imported = 0;

    /** @var list<array{row:int, message:string}> */
    public array $failed = [];

    /** @var list<array{row:int, message:string}> */
    public array $warnings = [];

    public function fail(int $row, string $message): void
    {
        $this->failed[] = ['row' => $row, 'message' => $message];
    }

    public function warn(int $row, string $message): void
    {
        $this->warnings[] = ['row' => $row, 'message' => $message];
    }

    /** @return array{imported:int, failed:list<array{row:int, message:string}>, warnings:list<array{row:int, message:string}>} */
    public function toArray(): array
    {
        return ['imported' => $this->imported, 'failed' => $this->failed, 'warnings' => $this->warnings];
    }
}
