<?php

namespace App\Http\Controllers\App;

use App\Http\Controllers\Controller;
use App\Http\Requests\App\ImportRequest;
use App\Support\Import\ImportColumn;
use App\Support\Import\ImportRegistry;
use App\Support\Import\SpreadsheetReader;
use Illuminate\Http\RedirectResponse;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Writer\XLSX\Writer;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/** Spreadsheet imports for every registered area (see ImportRegistry). */
class ImportController extends Controller
{
    public function store(ImportRequest $request, string $area): RedirectResponse
    {
        $importer = ImportRegistry::for($area);
        $rows = SpreadsheetReader::read($request->file('file'), $importer->columns());
        $result = $importer->import($rows, $request->user());

        return back()->with('importResult', $result->toArray());
    }

    /** An xlsx with just the header row of the area's columns. */
    public function template(string $area): BinaryFileResponse
    {
        $names = array_values(array_map(
            fn (ImportColumn $c) => $c->name,
            array_filter(ImportRegistry::for($area)->columns(), fn (ImportColumn $c) => ! $c->hidden),
        ));

        $path = tempnam(sys_get_temp_dir(), 'import-template');
        $writer = new Writer;
        $writer->openToFile($path);
        $writer->addRow(Row::fromValues($names));
        $writer->close();

        return response()->download($path, "{$area}-import-template.xlsx", [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ])->deleteFileAfterSend();
    }
}
