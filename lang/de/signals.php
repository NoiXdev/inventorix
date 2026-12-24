<?php

return [
    'audit' => [
        'overdue' => '{1} Audit seit :count Tag überfällig (:date)|[2,*] Audit seit :count Tagen überfällig (:date)',
        'due' => '{0} Audit heute fällig (:date)|{1} Audit fällig in :count Tag (:date)|[2,*] Audit fällig in :count Tagen (:date)',
    ],
    'checkin' => [
        'overdue' => '{1} Rückgabe seit :count Tag überfällig (:date)|[2,*] Rückgabe seit :count Tagen überfällig (:date)',
        'due' => '{0} Rückgabe heute erwartet (:date)|{1} Rückgabe erwartet in :count Tag (:date)|[2,*] Rückgabe erwartet in :count Tagen (:date)',
    ],
    'warranty' => [
        'ended' => '{1} Garantie seit :count Tag abgelaufen (:date)|[2,*] Garantie seit :count Tagen abgelaufen (:date)',
        'ending' => '{0} Garantie endet heute (:date)|{1} Garantie endet in :count Tag (:date)|[2,*] Garantie endet in :count Tagen (:date)',
    ],
];
