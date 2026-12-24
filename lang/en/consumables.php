<?php

return [
    'title' => 'Consumables',
    'import_label' => 'consumables',
    'new' => 'New consumable',
    'edit_title' => 'Edit consumable',
    'singular' => 'Consumable',
    'item_fallback' => 'consumable',
    'this_item' => 'this consumable',
    'archived_blocked' => 'Archived consumables cannot be checked out',
    'checkout_desc' => 'Handed to a user and not taken back. :remaining left.',
    'nothing_handed' => 'Nothing was handed out yet.',
    'tab' => [
        'handed' => 'Handed out',
    ],
    'sections' => 'Consumable sections',
    'requestable_desc' => 'Users may request this consumable.',
    'flash' => [
        'created' => 'Consumable created.',
        'updated' => 'Consumable updated.',
        'deleted' => 'Consumable deleted.',
        'checked_out' => 'Consumable checked out.',
        'n_checked_out' => ':count checked out.',
    ],
    'errors' => [
        'qty_below_out' => 'The quantity cannot be lower than the :count units already handed out.',
        'deleted' => 'The consumable is deleted.',
        'archived' => 'An archived consumable cannot be checked out.',
        'none_left' => 'None of this consumable is left.',
        'only_left' => 'Only :count of this consumable are left.',
    ],
];
