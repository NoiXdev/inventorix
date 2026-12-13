<?php

namespace App\Support\Import;

/** A row that cannot be imported; the message is shown to the user with the row's line number. */
class RowImportException extends \RuntimeException {}
