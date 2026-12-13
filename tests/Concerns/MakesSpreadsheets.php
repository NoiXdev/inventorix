<?php

namespace Tests\Concerns;

use DateTimeInterface;
use Illuminate\Http\UploadedFile;
use OpenSpout\Common\Entity\Cell;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Common\Entity\Style\Style;
use OpenSpout\Reader\XLSX\Reader;
use OpenSpout\Writer\XLSX\Writer;

/** Builds upload files for import tests. */
trait MakesSpreadsheets
{
    /**
     * An xlsx upload; each cell keeps its PHP type (string → text cell, int → number cell,
     * DateTimeInterface → date cell).
     *
     * @param  list<list<string|int|float|DateTimeInterface|null>>  $rows
     */
    protected function xlsx(array $rows, string $name = 'import.xlsx'): UploadedFile
    {
        $path = tempnam(sys_get_temp_dir(), 'xlsx').'.xlsx';
        $writer = new Writer;
        $writer->openToFile($path);
        $dateStyle = (new Style)->setFormat('dd.mm.yyyy');
        foreach ($rows as $values) {
            $writer->addRow(new Row(array_map(
                fn ($v) => $v instanceof DateTimeInterface ? Cell::fromValue($v, $dateStyle) : Cell::fromValue($v),
                $values,
            )));
        }
        $writer->close();

        return new UploadedFile($path, $name, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', null, true);
    }

    protected function csvFile(string $body, string $name = 'import.csv'): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($name, $body);
    }

    /**
     * The rows of an xlsx file, as plain values.
     *
     * @return list<list<mixed>>
     */
    protected function readXlsx(string $path): array
    {
        $reader = new Reader;
        $reader->open($path);
        $rows = [];
        foreach ($reader->getSheetIterator() as $sheet) {
            foreach ($sheet->getRowIterator() as $row) {
                $rows[] = $row->toArray();
            }
            break;
        }
        $reader->close();

        return $rows;
    }
}
