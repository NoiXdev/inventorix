<?php

return [
    'label' => 'Report',
    'label-plural' => 'Reports',

    'actions' => [
        'pdf' => 'Download PDF',
        'export' => 'Export',
    ],

    'pdf' => [
        'no_data' => 'No data for the selected filters.',
    ],

    'reports' => [
        'assets_per_employee' => [
            'label' => 'Assets per employee',
            'description' => 'All assets of one or more employees.',
            'filter' => [
                'employees' => 'Employees',
            ],
            'pdf' => [
                'no_owner' => 'Not assigned to an employee',
            ],
            'columns' => [
                'owner' => 'Employee',
                'category' => 'Category',
                'model' => 'Model',
                'serial' => 'Serial number',
                'state' => 'Status',
                'warranty_end' => 'Warranty until',
                'purchase_cost' => 'Purchase cost',
            ],
        ],
        'guarantee_status' => [
            'label' => 'Warranty status',
            'description' => 'Devices with a warranty end date; expired and soon-expiring ones highlighted.',
            'filter' => [
                'status' => 'Status',
                'employees' => 'Employees',
            ],
            'status' => [
                'expired' => 'Expired',
                'expiring_soon' => 'Expiring soon',
                'valid' => 'Valid',
                'none' => 'No warranty',
            ],
            'columns' => [
                'owner' => 'Assigned to',
                'model' => 'Model',
                'serial' => 'Serial number',
                'warranty_end' => 'Warranty until',
                'state' => 'Warranty status',
                'days_left' => 'Days remaining',
            ],
        ],
        'inventory_by_location' => [
            'label' => 'Inventory by location',
            'description' => 'All assets at one or more locations.',
            'filter' => [
                'locations' => 'Locations',
            ],
            'columns' => [
                'location' => 'Location',
                'category' => 'Category',
                'model' => 'Model',
                'serial' => 'Serial number',
                'state' => 'Status',
                'owner' => 'Assigned to',
            ],
        ],
        'asset_value' => [
            'label' => 'Asset value / finance',
            'description' => 'Purchase value grouped by employee, category or status – aggregated or in detail.',
            'filter' => [
                'group_by' => 'Group by',
                'detailed' => 'Detailed view (per asset)',
            ],
            'group_by' => [
                'employee' => 'Employee',
                'category' => 'Category',
                'state' => 'Status',
            ],
            'columns' => [
                'group' => 'Group',
                'assets_count' => 'Count',
                'total_price' => 'Total value',
                'owner' => 'Employee',
                'category' => 'Category',
                'model' => 'Model',
                'serial' => 'Serial number',
                'state' => 'Status',
                'purchase_cost' => 'Purchase cost',
            ],
            'total' => 'Total',
        ],
        'state_overview' => [
            'label' => 'Status overview',
            'description' => 'Number and total value of assets per status.',
            'columns' => [
                'state' => 'Status',
                'assets_count' => 'Count',
                'total_price' => 'Total value',
            ],
        ],
        'maintenance_history' => [
            'label' => 'Maintenance history',
            'description' => 'Maintenance and repairs per asset in the period, with costs.',
            'filter' => [
                'from' => 'From',
                'to' => 'To',
                'status' => 'Status',
                'type' => 'Type',
                'supplier' => 'Supplier',
            ],
            'status' => [
                'open' => 'Open',
                'completed' => 'Completed',
            ],
            'columns' => [
                'asset' => 'Asset',
                'owner' => 'Assigned to',
                'title' => 'Title',
                'type' => 'Type',
                'supplier' => 'Supplier',
                'start_date' => 'Start',
                'completion_date' => 'Completion',
                'warranty' => 'Warranty',
                'cost' => 'Cost',
                'state' => 'Status',
            ],
        ],
        'asset_aging' => [
            'label' => 'Age / replacement planning',
            'description' => 'Assets older than a chosen number of years.',
            'filter' => [
                'min_age_years' => 'Minimum age (years)',
            ],
            'columns' => [
                'model' => 'Model',
                'serial' => 'Serial number',
                'owner' => 'Assigned to',
                'purchase_date' => 'Purchase date',
                'age_years' => 'Age (years)',
                'purchase_cost' => 'Purchase cost',
                'state' => 'Status',
            ],
        ],
        'handover_history' => [
            'label' => 'Handover history',
            'description' => 'Handovers/returns with recipient and number of assets.',
            'filter' => [
                'type' => 'Type',
                'from' => 'From',
                'to' => 'To',
            ],
            'columns' => [
                'signed_at' => 'Date',
                'type' => 'Type',
                'recipient' => 'Recipient',
                'assets_count' => 'Assets',
                'created_by' => 'Created by',
            ],
        ],
    ],
];
