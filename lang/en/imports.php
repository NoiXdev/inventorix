<?php

return [
    'locale_help' => 'de or en (Deutsch / English); leave blank to use the default language.',
    'invalid_locale' => 'Invalid language in :column: :value.',
    'button' => 'Import',
    'title' => 'Import :label',
    'help' => 'Upload an Excel (.xlsx) or CSV file, at most 2000 rows. The first row names the columns, in any order; unknown columns are ignored. Rows that fail are listed, the others are imported.',
    'locations_first' => 'Import locations first — other imports create unknown locations at the top level.',
    'download_template' => 'Download template',
    'columns' => 'Columns',
    'required' => 'required',
    'file' => 'File',
    'file_hint' => 'Excel (.xlsx) or CSV',
    'result' => [
        'imported' => 'Imported :count',
        'failed' => ':count failed',
        'warnings' => '{1} :count warning|[0,*] :count warnings',
        'failed_rows' => 'Failed rows',
        'warnings_list' => 'Warnings',
        'row' => 'Row :row: :message',
    ],
];
