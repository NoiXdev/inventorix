<?php

return [
    'nav' => [
        'label' => 'Handovers',
        'group' => 'Inventory',
    ],
    'resource' => [
        'label' => 'Handover',
        'plural' => 'Handovers',
    ],
    'type' => [
        'issue' => 'Issue',
        'lend' => 'Loan',
        'return' => 'Return',
        'return_defect' => 'Return (defective)',
    ],
    'recipient_kind' => [
        'internal' => 'Internal employee',
        'external' => 'External person',
    ],
    'recipient' => [
        'name' => 'Name',
        'email' => 'Email',
        'select_user' => 'Select employee',
    ],
    'form' => [
        'accessories' => 'Accessories',
        'accessories_placeholder' => 'e.g. charger, USB-C cable, bag',
        'condition_notes' => 'Condition notes',
        'condition_notes_placeholder' => 'e.g. scratches on the lid',
        'terms_header' => 'Agreement',
    ],
    'sign' => [
        'pad_label' => 'Signature',
        'clear' => 'Clear',
        'required' => 'Please sign to complete the handover.',
        'submit_with_email' => 'Hand over and send by email',
        'submit_without_email' => 'Hand over',
    ],
    'wizard' => [
        'step' => [
            'type' => 'Type & items',
            'recipient' => 'Recipient',
            'details' => 'Details',
            'sign' => 'Signature',
        ],
    ],
    'action' => [
        'handover' => 'Handover',
        'return' => 'Return',
        'bulk' => 'Handover (multiple)',
        'new' => 'New handover',
        'retry_pdf' => 'Regenerate PDF',
    ],
    'notification' => [
        'success' => 'Handover signed. The PDF is being generated.',
        'pdf_failed' => 'PDF generation failed — please try again.',
        'email_sent' => 'Email sent to :email.',
        'state_conflict' => 'The status of one or more items has changed. Please restart the handover.',
        'invalid_signature' => 'Invalid signature — please try again.',
        'view_handover' => 'Open handover',
        'pdf_retry_dispatched' => 'PDF generation started — please reload the page.',
    ],
    'pdf' => [
        'title' => 'Handover record',
        'type' => 'Type',
        'recipient' => 'Recipient',
        'recipient_internal' => 'Internal employee',
        'recipient_external' => 'External person',
        'email' => 'Email',
        'handed_by' => 'Handed over by',
        'signed_at' => 'Signed on',
        'signed_ip' => 'IP address',
        'assets' => 'Items',
        'accessories' => 'Accessories',
        'condition' => 'Condition',
        'terms' => 'Agreement',
        'signature' => 'Signature',
        'state_transition' => ':from → :to',
    ],
    'mail' => [
        'subject' => 'Handover record — :type',
        'intro' => 'Hello :name,',
        'body' => 'please find attached the handover record for the items handed over to you on :date.',
        'outro' => 'If you have any questions, please contact us.',
    ],
    'history' => [
        'event' => [
            'handover_completed' => 'Handover completed',
        ],
        'summary' => [
            'handover_completed' => ':type — :recipient',
        ],
    ],
    'list' => [
        'column' => [
            'signed_at' => 'Date',
            'type' => 'Type',
            'recipient' => 'Recipient',
            'asset_count' => 'Items',
            'created_by' => 'Handled by',
            'pdf' => 'PDF',
        ],
        'pdf_pending' => 'Generating …',
        'pdf_download' => 'Download',
    ],
    'view' => [
        'recipient_section' => 'Recipient',
        'details_section' => 'Details',
        'assets_section' => 'Items',
        'signature_section' => 'Signature',
        'meta_section' => 'Metadata',
    ],
];
