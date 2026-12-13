<?php

namespace App\Support\Import;

use App\Models\User;
use App\Support\Assets\AssetImport;
use App\Support\Import\Importers\AccessoryImporter;
use App\Support\Import\Importers\ComponentImporter;
use App\Support\Import\Importers\ConsumableImporter;
use App\Support\Import\Importers\LicenseImporter;
use App\Support\Import\Importers\LocationImporter;
use App\Support\Import\Importers\UserImporter;
use InvalidArgumentException;

/**
 * The areas that can be imported: area slug => importer and the permission (besides
 * `import`) needed to import it. Add an area here and its routes, template and the
 * `importColumns` prop follow.
 */
final class ImportRegistry
{
    /** @var array<string, array{0: class-string<Importer>, 1: string}> */
    private const AREAS = [
        'assets' => [AssetImport::class, 'assets.create'],
        'users' => [UserImporter::class, 'users.create'],
        'locations' => [LocationImporter::class, 'locations.create'],
        'licenses' => [LicenseImporter::class, 'licenses.create'],
        'accessories' => [AccessoryImporter::class, 'accessories.create'],
        'consumables' => [ConsumableImporter::class, 'consumables.create'],
        'components' => [ComponentImporter::class, 'components.create'],
    ];

    /** @return list<string> */
    public static function areas(): array
    {
        return array_keys(self::AREAS);
    }

    public static function has(string $area): bool
    {
        return isset(self::AREAS[$area]);
    }

    public static function for(string $area): Importer
    {
        return app(self::entry($area)[0]);
    }

    /** The area's create permission, needed besides `import`. */
    public static function permission(string $area): string
    {
        return self::entry($area)[1];
    }

    /** Whether the user may import into the area: `import` plus the area permission. */
    public static function allows(?User $user, string $area): bool
    {
        return $user !== null && self::has($area)
            && $user->hasAccess('import') && $user->hasAccess(self::permission($area));
    }

    /**
     * The columns for the import dialog, or [] when the user may not import the area.
     *
     * @return list<array{name:string, required:bool, help:string}>
     */
    public static function dialogColumns(string $area, ?User $user): array
    {
        if (! self::allows($user, $area)) {
            return [];
        }

        return array_values(array_map(
            fn (ImportColumn $c) => $c->toArray(),
            array_filter(self::for($area)->columns(), fn (ImportColumn $c) => ! $c->hidden),
        ));
    }

    /** @return array{0: class-string<Importer>, 1: string} */
    private static function entry(string $area): array
    {
        return self::AREAS[$area] ?? throw new InvalidArgumentException("No importer for area [{$area}].");
    }
}
