<?php

namespace Tests\Unit\Import;

use App\Support\Import\ImportColumn;
use App\Support\Import\SpreadsheetReader;
use App\Support\Import\ValueParser;
use DateTimeImmutable;
use DateTimeInterface;
use Illuminate\Validation\ValidationException;
use Tests\Concerns\MakesSpreadsheets;
use Tests\TestCase;

class SpreadsheetReaderTest extends TestCase
{
    use MakesSpreadsheets;

    /** @return list<ImportColumn> */
    private function columns(): array
    {
        return [
            new ImportColumn('first_name', required: true),
            new ImportColumn('employee_number'),
            new ImportColumn('city', aliases: ['town']),
            new ImportColumn('zip'),
        ];
    }

    /** Rows without the line marker, for comparing values. */
    private function values(array $rows): array
    {
        return array_map(fn (array $r) => array_diff_key($r, [SpreadsheetReader::LINE => true]), $rows);
    }

    public function test_xlsx_and_csv_with_the_same_data_give_the_same_rows(): void
    {
        $data = [['first_name', 'employee_number', 'city', 'zip'], ['Ada', 'E1', 'Berlin', '10115'], ['Max', 'E2', 'Köln', '50667']];
        $csv = implode("\n", array_map(fn ($r) => implode(',', $r), $data))."\n";

        $fromXlsx = SpreadsheetReader::read($this->xlsx($data), $this->columns());
        $fromCsv = SpreadsheetReader::read($this->csvFile($csv), $this->columns());

        $this->assertSame($fromCsv, $fromXlsx);
        $this->assertSame([
            ['first_name' => 'Ada', 'employee_number' => 'E1', 'city' => 'Berlin', 'zip' => '10115', SpreadsheetReader::LINE => '2'],
            ['first_name' => 'Max', 'employee_number' => 'E2', 'city' => 'Köln', 'zip' => '50667', SpreadsheetReader::LINE => '3'],
        ], array_map(fn ($r) => array_intersect_key($r, array_flip(['first_name', 'employee_number', 'city', 'zip', SpreadsheetReader::LINE])), $fromCsv));
    }

    public function test_header_is_normalised_reordered_aliased_and_unknown_columns_ignored(): void
    {
        $csv = " Employee Number ,Shoe-Size,Town,FIRST_NAME\nE7,44,Bonn,Ada\n";

        $rows = SpreadsheetReader::read($this->csvFile($csv), $this->columns());

        $this->assertSame([['first_name' => 'Ada', 'employee_number' => 'E7', 'city' => 'Bonn', 'zip' => null]], $this->values($rows));
    }

    public function test_non_breaking_spaces_are_trimmed_from_headers_and_values(): void
    {
        $rows = SpreadsheetReader::read($this->csvFile("\u{A0}First Name\u{A0},city\n\u{A0}Ada\u{A0},\u{A0}\n"), $this->columns());

        $this->assertSame('Ada', $rows[0]['first_name']);
        $this->assertNull($rows[0]['city']);
    }

    public function test_missing_required_column_rejects_the_file_naming_it(): void
    {
        try {
            SpreadsheetReader::read($this->csvFile("city,zip\nBonn,53111\n"), $this->columns());
            $this->fail('No exception');
        } catch (ValidationException $e) {
            $this->assertStringContainsString('first_name', $e->errors()['file'][0]);
        }
    }

    public function test_more_than_the_maximum_rows_rejects_the_file(): void
    {
        $csv = "first_name\n".str_repeat("Ada\n", 2001);

        $this->expectException(ValidationException::class);
        SpreadsheetReader::read($this->csvFile($csv), $this->columns());
    }

    public function test_exactly_the_maximum_rows_is_fine(): void
    {
        $csv = "first_name\n".str_repeat("Ada\n", 2000);

        $this->assertCount(2000, SpreadsheetReader::read($this->csvFile($csv), $this->columns()));
    }

    public function test_header_only_and_blank_rows_give_no_rows(): void
    {
        $this->assertSame([], SpreadsheetReader::read($this->csvFile("first_name,city\n"), $this->columns()));
        $this->assertSame([], SpreadsheetReader::read($this->csvFile("first_name,city\n,\n\n  \n"), $this->columns()));
        $this->assertSame([], SpreadsheetReader::read($this->xlsx([['first_name', 'city'], ['', ''], [null, null]]), $this->columns()));
    }

    public function test_blank_rows_are_skipped_but_line_numbers_stay_true(): void
    {
        $rows = SpreadsheetReader::read($this->csvFile("first_name\nAda\n\nMax\n"), $this->columns());

        $this->assertSame(['2', '4'], array_column($rows, SpreadsheetReader::LINE));
    }

    public function test_semicolon_csv_with_bom_keeps_umlauts_and_columns(): void
    {
        $csv = "\u{FEFF}first_name;city;zip\r\nJürgen;München;80331\r\n";

        $rows = SpreadsheetReader::read($this->csvFile($csv), $this->columns());

        $this->assertSame([['first_name' => 'Jürgen', 'employee_number' => null, 'city' => 'München', 'zip' => '80331']], $this->values($rows));
    }

    public function test_xlsx_text_and_number_cells_for_text_columns(): void
    {
        $rows = SpreadsheetReader::read($this->xlsx([
            ['first_name', 'zip', 'employee_number'],
            ['Ada', '01234', 42],
            ['Max', '00007', 12.5],
        ]), $this->columns());

        $this->assertSame('01234', $rows[0]['zip']);
        // Number cells stay typed; text columns read them as written.
        $this->assertSame(42, $rows[0]['employee_number']);
        $this->assertSame('42', ValueParser::text($rows[0]['employee_number']));
        $this->assertSame('12.5', ValueParser::text($rows[1]['employee_number']));
    }

    public function test_xlsx_number_cells_with_three_decimals_are_not_read_as_thousands(): void
    {
        $columns = [...$this->columns(), new ImportColumn('purchase_cost')];

        $rows = SpreadsheetReader::read($this->xlsx([
            ['first_name', 'purchase_cost'],
            ['Ada', 12.075],
            ['Max', 2.495],
            ['Eve', 1500],
        ]), $columns);

        $this->assertSame(12.075, $rows[0]['purchase_cost']);
        $this->assertContains(ValueParser::decimal($rows[0]['purchase_cost']), ['12.07', '12.08']);
        $this->assertContains(ValueParser::decimal($rows[1]['purchase_cost']), ['2.49', '2.50']);
        $this->assertSame('1500.00', ValueParser::decimal($rows[2]['purchase_cost']));
    }

    public function test_a_date_typed_header_cell_does_not_crash_the_reader(): void
    {
        $rows = SpreadsheetReader::read($this->xlsx([
            ['first_name', new DateTimeImmutable('2026-03-05'), 'city'],
            ['Ada', 'x', 'Bonn'],
        ]), $this->columns());

        $this->assertSame([['first_name' => 'Ada', 'employee_number' => null, 'city' => 'Bonn', 'zip' => null]], $this->values($rows));
    }

    public function test_excel_date_cell_comes_back_as_a_date(): void
    {
        $columns = [...$this->columns(), new ImportColumn('start_date')];

        $rows = SpreadsheetReader::read($this->xlsx([
            ['first_name', 'start_date'],
            ['Ada', new DateTimeImmutable('2026-03-05')],
        ]), $columns);

        $this->assertInstanceOf(DateTimeInterface::class, $rows[0]['start_date']);
        $this->assertSame('2026-03-05', $rows[0]['start_date']->format('Y-m-d'));
    }

    public function test_unreadable_xlsx_rejects_the_file(): void
    {
        $this->expectException(ValidationException::class);
        SpreadsheetReader::read($this->csvFile('not a zip', 'broken.xlsx'), $this->columns());
    }
}
