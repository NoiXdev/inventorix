<?php

return [
    'label' => 'Auswertung',
    'label-plural' => 'Auswertungen',

    'actions' => [
        'pdf' => 'PDF herunterladen',
        'export' => 'Exportieren',
    ],

    'pdf' => [
        'no_data' => 'Keine Daten für die gewählten Filter.',
    ],

    'reports' => [
        'assets_per_employee' => [
            'label' => 'Assets pro Mitarbeiter',
            'description' => 'Alle Assets eines oder mehrerer Mitarbeiter.',
            'filter' => [
                'employees' => 'Mitarbeiter',
            ],
            'pdf' => [
                'no_owner' => 'Ohne Mitarbeiter zugeordnet',
            ],
            'columns' => [
                'owner' => 'Mitarbeiter',
                'category' => 'Kategorie',
                'model' => 'Modell',
                'serial' => 'Seriennummer',
                'state' => 'Status',
                'warranty_end' => 'Garantie bis',
                'purchase_cost' => 'Kaufpreis',
            ],
        ],
        'guarantee_status' => [
            'label' => 'Garantie-Status',
            'description' => 'Geräte mit Garantieablauf; abgelaufen und bald ablaufend hervorgehoben.',
            'filter' => [
                'status' => 'Status',
                'employees' => 'Mitarbeiter',
            ],
            'status' => [
                'expired' => 'Abgelaufen',
                'expiring_soon' => 'Läuft bald ab',
                'valid' => 'Gültig',
                'none' => 'Keine Garantie',
            ],
            'columns' => [
                'owner' => 'Zugewiesen an',
                'model' => 'Modell',
                'serial' => 'Seriennummer',
                'warranty_end' => 'Garantie bis',
                'state' => 'Garantie-Status',
                'days_left' => 'Tage verbleibend',
            ],
        ],
        'inventory_by_location' => [
            'label' => 'Bestand nach Standort',
            'description' => 'Alle Assets an einem oder mehreren Standorten.',
            'filter' => [
                'locations' => 'Standorte',
            ],
            'columns' => [
                'location' => 'Standort',
                'category' => 'Kategorie',
                'model' => 'Modell',
                'serial' => 'Seriennummer',
                'state' => 'Status',
                'owner' => 'Zugewiesen an',
            ],
        ],
        'asset_value' => [
            'label' => 'Asset-Wert / Finanzen',
            'description' => 'Kaufwert gruppiert nach Mitarbeiter, Kategorie oder Status – aggregiert oder im Detail.',
            'filter' => [
                'group_by' => 'Gruppieren nach',
                'detailed' => 'Detailansicht (pro Asset)',
            ],
            'group_by' => [
                'employee' => 'Mitarbeiter',
                'category' => 'Kategorie',
                'state' => 'Status',
            ],
            'columns' => [
                'group' => 'Gruppe',
                'assets_count' => 'Anzahl',
                'total_price' => 'Gesamtwert',
                'owner' => 'Mitarbeiter',
                'category' => 'Kategorie',
                'model' => 'Modell',
                'serial' => 'Seriennummer',
                'state' => 'Status',
                'purchase_cost' => 'Kaufpreis',
            ],
            'total' => 'Gesamt',
        ],
        'state_overview' => [
            'label' => 'Status-Übersicht',
            'description' => 'Anzahl und Gesamtwert der Assets je Status.',
            'columns' => [
                'state' => 'Status',
                'assets_count' => 'Anzahl',
                'total_price' => 'Gesamtwert',
            ],
        ],
        'maintenance_history' => [
            'label' => 'Wartungshistorie',
            'description' => 'Wartungen und Reparaturen je Asset im Zeitraum, mit Kosten.',
            'filter' => [
                'from' => 'Von',
                'to' => 'Bis',
                'status' => 'Status',
                'type' => 'Art',
                'supplier' => 'Lieferant',
            ],
            'status' => [
                'open' => 'Offen',
                'completed' => 'Abgeschlossen',
            ],
            'columns' => [
                'asset' => 'Asset',
                'owner' => 'Zugewiesen an',
                'title' => 'Titel',
                'type' => 'Art',
                'supplier' => 'Lieferant',
                'start_date' => 'Beginn',
                'completion_date' => 'Abschluss',
                'warranty' => 'Garantie',
                'cost' => 'Kosten',
                'state' => 'Status',
            ],
        ],
        'asset_aging' => [
            'label' => 'Alter / Ersatzplanung',
            'description' => 'Assets, die älter als eine gewählte Anzahl Jahre sind.',
            'filter' => [
                'min_age_years' => 'Mindestalter (Jahre)',
            ],
            'columns' => [
                'model' => 'Modell',
                'serial' => 'Seriennummer',
                'owner' => 'Zugewiesen an',
                'purchase_date' => 'Kaufdatum',
                'age_years' => 'Alter (Jahre)',
                'purchase_cost' => 'Kaufpreis',
                'state' => 'Status',
            ],
        ],
        'handover_history' => [
            'label' => 'Übergabe-Historie',
            'description' => 'Übergaben/Rücknahmen mit Empfänger und Anzahl Assets.',
            'filter' => [
                'type' => 'Typ',
                'from' => 'Von',
                'to' => 'Bis',
            ],
            'columns' => [
                'signed_at' => 'Datum',
                'type' => 'Typ',
                'recipient' => 'Empfänger',
                'assets_count' => 'Assets',
                'created_by' => 'Erstellt von',
            ],
        ],
    ],
];
