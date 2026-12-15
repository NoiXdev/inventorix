<?php

namespace Tests\Feature\Locale;

use Illuminate\Support\Arr;
use Illuminate\Support\Facades\File;
use Symfony\Component\Finder\Finder;
use Tests\TestCase;

class TranslationFilesTest extends TestCase
{
    /** @return array<string, array<string, string>> file name => flattened keys */
    private function load(string $locale): array
    {
        $files = [];
        foreach (glob(lang_path("{$locale}/*.php")) as $path) {
            $files[basename($path, '.php')] = Arr::dot(require $path);
        }
        ksort($files);

        return $files;
    }

    public function test_every_lang_file_exists_in_both_locales_with_identical_keys(): void
    {
        $en = $this->load('en');
        $de = $this->load('de');

        $this->assertNotEmpty($en);
        $this->assertSame(array_keys($en), array_keys($de), 'lang/en and lang/de must contain the same files.');

        foreach ($en as $file => $keys) {
            $enKeys = array_keys($keys);
            $deKeys = array_keys($de[$file]);
            sort($enKeys);
            sort($deKeys);
            $this->assertSame($enKeys, $deKeys, "Keys differ in {$file}.php");
        }
    }

    public function test_placeholders_match(): void
    {
        $en = $this->load('en');
        $de = $this->load('de');
        $names = function (string $text): array {
            preg_match_all('/:([a-z_]+)/i', $text, $m);
            $found = array_values(array_unique($m[1]));
            sort($found);

            return $found;
        };

        foreach ($en as $file => $keys) {
            foreach ($keys as $key => $value) {
                $this->assertSame(
                    $names((string) $value),
                    $names((string) ($de[$file][$key] ?? '')),
                    "Placeholders differ for {$file}.{$key}",
                );
            }
        }
    }

    public function test_used_keys_exist(): void
    {
        $en = $this->load('en');
        $finder = (new Finder)->files()
            ->in([app_path(), resource_path('views')])
            ->name(['*.php']);

        $missing = [];
        foreach ($finder as $file) {
            $source = $file->getContents();
            // Whole-literal first arguments only; interpolated ("{$t}.x") or concatenated
            // ('type.'.$x) keys cannot be checked statically.
            preg_match_all('/(?:\b__|\btrans_choice|\btrans|@lang)\(\s*([\'"])([^\'"$]+)\1\s*[,)]/', $source, $m);
            foreach ($m[2] as $key) {
                $group = strtok($key, '.');
                if (! isset($en[$group]) || ! str_contains($key, '.')) {
                    continue;
                }
                $path = substr($key, strlen($group) + 1);
                if (! array_key_exists($path, $en[$group])) {
                    $missing[] = $key.' ('.$file->getRelativePathname().')';
                }
            }
        }

        $this->assertSame([], array_values(array_unique($missing)), "Missing translation keys:\n".implode("\n", $missing));
    }

    public function test_exported_json_is_in_sync(): void
    {
        $dir = sys_get_temp_dir().'/lang-export-'.uniqid();

        try {
            $this->artisan('lang:export', ['--path' => $dir])->assertSuccessful();

            foreach (['en', 'de'] as $locale) {
                $committed = resource_path("js/lang/{$locale}.json");
                $this->assertFileExists($committed);
                $this->assertSame(
                    json_decode(File::get($committed), true),
                    json_decode(File::get("{$dir}/{$locale}.json"), true),
                    "resources/js/lang/{$locale}.json is out of date; run `php artisan lang:export`.",
                );
                $this->assertSame(File::get($committed), File::get("{$dir}/{$locale}.json"));
            }
        } finally {
            File::deleteDirectory($dir);
        }
    }
}
