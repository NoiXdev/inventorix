<?php

return [
    'mail' => [
        'subject' => 'Garantie-Ablauf: :count Asset(s) benötigen Aufmerksamkeit',
        'greeting' => 'Garantie-Übersicht',
        'intro' => 'Die folgenden Assets nähern sich dem Garantieende oder haben es bereits erreicht.',
        'section' => [
            'expired' => 'Garantie abgelaufen',
            'lead' => 'Garantie endet in :days Tagen',
        ],
        'col' => [
            'owner' => 'Zugewiesen an',
            'model' => 'Modell',
            'serial' => 'Seriennummer',
            'guarantee_end' => 'Garantieende',
            'days_left' => 'Verbleibende Tage',
        ],
        'outro' => 'Diese Nachricht wurde automatisch von Inventorix versendet.',
    ],
];
