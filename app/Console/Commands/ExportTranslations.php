<?php

namespace App\Console\Commands;

use App\Support\Locale\Locales;
use Illuminate\Console\Command;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\File;

/**
 * Flattens lang/{locale}/*.php into resources/js/lang/{locale}.json ("<file>.<dot.path>" => string)
 * for the frontend. Run after every change to a lang file and commit the result.
 */
class ExportTranslations extends Command
{
    protected $signature = 'lang:export {--path= : Target directory (defaults to resources/js/lang)}';

    protected $description = 'Export the PHP translation files as flat JSON dictionaries for the frontend.';

    public function handle(): int
    {
        $target = $this->option('path') ?: resource_path('js/lang');
        File::ensureDirectoryExists($target);

        foreach (Locales::SUPPORTED as $locale) {
            $flat = [];
            $files = glob(lang_path("{$locale}/*.php")) ?: [];
            sort($files);

            foreach ($files as $path) {
                $group = basename($path, '.php');
                foreach (Arr::dot(require $path) as $key => $value) {
                    // Empty nested arrays flatten to []; only strings are translations.
                    if (is_string($value)) {
                        $flat["{$group}.{$key}"] = $value;
                    }
                }
            }

            ksort($flat, SORT_STRING);
            $json = json_encode($flat, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
            File::put("{$target}/{$locale}.json", $json."\n");

            $this->info(sprintf('Wrote %d keys to %s/%s.json', count($flat), $target, $locale));
        }

        return self::SUCCESS;
    }
}
