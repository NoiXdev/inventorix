<?php

return [
    'mail' => [
        'subject' => 'Warranty expiry: :count asset(s) need attention',
        'greeting' => 'Warranty overview',
        'intro' => 'The following assets are approaching or have reached the end of their warranty.',
        'section' => [
            'expired' => 'Warranty expired',
            'lead' => 'Warranty ends in :days days',
        ],
        'col' => [
            'owner' => 'Assigned to',
            'model' => 'Model',
            'serial' => 'Serial number',
            'guarantee_end' => 'Warranty end',
            'days_left' => 'Days remaining',
        ],
        'outro' => 'This message was sent automatically by Inventorix.',
    ],
    'widget' => [
        'stats' => [
            'expired' => 'Warranty expired',
            'soon_30' => 'Expires in ≤ 30 days',
            'soon_90' => 'Expires in ≤ 90 days',
        ],
        'table' => [
            'heading' => 'Warranties expiring soon',
            'owner' => 'Assigned to',
            'model' => 'Model',
            'serial' => 'Serial number',
            'guarantee_end' => 'Warranty end',
            'days_left' => 'Days',
        ],
    ],
];
