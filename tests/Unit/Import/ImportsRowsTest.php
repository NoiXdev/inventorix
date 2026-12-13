<?php

namespace Tests\Unit\Import;

use App\Support\Import\ImportResult;
use App\Support\Import\ImportsRows;
use App\Support\Import\RowImportException;
use App\Support\Import\SpreadsheetReader;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Tests\TestCase;

class ImportsRowsTest extends TestCase
{
    private function runRows(array $rows): ImportResult
    {
        $runner = new class
        {
            use ImportsRows;

            public function go(array $rows, ImportResult $result): void
            {
                $this->eachRow($rows, 2, $result, function (array $row): void {
                    match ($row['kind']) {
                        'row' => throw new RowImportException('Bad value.'),
                        'crash' => throw new RuntimeException('SQLSTATE[23000]: secret table details'),
                        default => null,
                    };
                });
            }
        };
        $result = new ImportResult;
        $runner->go($rows, $result);

        return $result;
    }

    public function test_row_errors_show_their_message_and_unexpected_errors_a_generic_one(): void
    {
        $result = $this->runRows([
            ['kind' => 'ok', SpreadsheetReader::LINE => '2'],
            ['kind' => 'row', SpreadsheetReader::LINE => '3'],
            ['kind' => 'crash', SpreadsheetReader::LINE => '5'],
            ['kind' => 'ok'], // no line marker: falls back to firstLine + index
        ]);

        $this->assertSame(2, $result->imported);
        $this->assertSame([
            ['row' => 3, 'message' => 'Bad value.'],
            ['row' => 5, 'message' => 'Unexpected error in this row.'],
        ], $result->failed);
    }

    public function test_unexpected_errors_are_reported(): void
    {
        Log::spy();

        $this->runRows([['kind' => 'crash']]);

        Log::shouldHaveReceived('error')->withArgs(fn ($message) => str_contains((string) $message, 'secret table details'))->once();
    }
}
