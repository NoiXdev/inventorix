<?php

return [
    'locale_help' => 'de oder en (Deutsch / English); leer lassen, um die Standardsprache zu verwenden.',
    'invalid_locale' => 'Ungültige Sprache in :column: :value.',
    'button' => 'Importieren',
    'title' => ':label importieren',
    'help' => 'Laden Sie eine Excel-Datei (.xlsx) oder CSV-Datei mit höchstens 2000 Zeilen hoch. Die erste Zeile benennt die Spalten, in beliebiger Reihenfolge; unbekannte Spalten werden ignoriert. Fehlerhafte Zeilen werden aufgelistet, die übrigen werden importiert.',
    'locations_first' => 'Importieren Sie zuerst die Standorte — andere Importe legen unbekannte Standorte auf oberster Ebene an.',
    'download_template' => 'Vorlage herunterladen',
    'columns' => 'Spalten',
    'required' => 'erforderlich',
    'file' => 'Datei',
    'file_hint' => 'Excel (.xlsx) oder CSV',
    'result' => [
        'imported' => ':count importiert',
        'failed' => ':count fehlgeschlagen',
        'warnings' => '{1} :count Warnung|[0,*] :count Warnungen',
        'failed_rows' => 'Fehlgeschlagene Zeilen',
        'warnings_list' => 'Warnungen',
        'row' => 'Zeile :row: :message',
    ],
];
