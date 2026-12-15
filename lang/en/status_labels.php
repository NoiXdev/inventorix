<?php

return [
    'new' => 'New status label',
    'edit_title' => 'Edit status label',
    'fallback' => 'Status label',
    'item_fallback' => 'status',
    'delete_this' => 'Delete this status?',
    'assets_keep' => '{1} :count asset will keep this status.|[0,*] :count assets will keep this status.',
    'default' => 'Default',
    'in_navigation' => 'In navigation',
    'used_by_handovers' => 'Used by handovers',
    'delete_blocked' => 'Used by handovers; can be renamed but not deleted',
    'system_description' => 'Handovers move assets into and out of this status, so it can be renamed but not deleted.',
    'status_type' => 'Status type',
    'default_for_new' => 'Default for new assets',
    'default_for_new_description' => 'Preselected when creating an asset. Only one status can be the default.',
    'show_in_nav' => 'Show in navigation',
    'show_in_nav_description' => 'List this status under Assets in the sidebar.',
    'flash' => [
        'created' => 'Status label created.',
        'updated' => 'Status label updated.',
        'deleted' => 'Status label deleted.',
    ],
    'errors' => [
        'system' => 'This status is used by handovers and cannot be deleted. Rename it instead.',
    ],
];
