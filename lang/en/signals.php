<?php

return [
    'audit' => [
        'overdue' => '{1} Audit overdue by :count day (:date)|[2,*] Audit overdue by :count days (:date)',
        'due' => '{0} Audit due today (:date)|{1} Audit due in :count day (:date)|[2,*] Audit due in :count days (:date)',
    ],
    'checkin' => [
        'overdue' => '{1} Check-in overdue by :count day (:date)|[2,*] Check-in overdue by :count days (:date)',
        'due' => '{0} Check-in expected today (:date)|{1} Check-in expected in :count day (:date)|[2,*] Check-in expected in :count days (:date)',
    ],
    'warranty' => [
        'ended' => '{1} Warranty ended :count day ago (:date)|[2,*] Warranty ended :count days ago (:date)',
        'ending' => '{0} Warranty ends today (:date)|{1} Warranty ends in :count day (:date)|[2,*] Warranty ends in :count days (:date)',
    ],
];
