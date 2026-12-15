<?php

namespace App\Support\Import\Importers;

use App\Models\Department;
use App\Models\User;
use App\Support\Import\ImportColumn;
use App\Support\Import\Importer;
use App\Support\Import\ImportResult;
use App\Support\Import\ImportsRows;
use App\Support\Import\RelatedRecords;
use App\Support\Import\RowImportException;
use App\Support\Import\ValueParser;
use App\Support\Locale\Locales;

/**
 * Creates users like the quick-create does: login disabled, no password, no groups, no mails.
 * Managers are linked in a second pass so a manager may come later in the file.
 */
class UserImporter implements Importer
{
    use ImportsRows;

    public static function area(): string
    {
        return 'users';
    }

    public function columns(): array
    {
        return [
            new ImportColumn('first_name', required: true, aliases: ['firstname', 'first']),
            new ImportColumn('last_name', required: true, aliases: ['lastname', 'last']),
            new ImportColumn('email', required: true, help: __('imports.column_help.email')),
            new ImportColumn('employee_number', help: __('imports.column_help.leading_zeros'), aliases: ['employee_num']),
            new ImportColumn('job_title', aliases: ['jobtitle']),
            new ImportColumn('department', help: __('imports.column_help.department')),
            new ImportColumn('manager_email', help: __('imports.column_help.manager_email')),
            new ImportColumn('location', help: __('imports.column_help.user_location')),
            new ImportColumn('phone'),
            new ImportColumn('mobile'),
            new ImportColumn('start_date', help: __('imports.column_help.date')),
            new ImportColumn('end_date', help: __('imports.column_help.date')),
            new ImportColumn('notes'),
            new ImportColumn('locale', help: __('imports.locale_help'), aliases: ['language']),
        ];
    }

    public function import(array $rows, User $actor, int $firstLine = 2): ImportResult
    {
        $result = new ImportResult;
        /** @var list<array{line:int, id:string, email:string}> $managers */
        $managers = [];

        $this->eachRow($rows, $firstLine, $result, function (array $row, int $line) use (&$managers): void {
            [$user, $managerEmail] = $this->createUser($row);
            if ($managerEmail !== null) {
                $managers[] = ['line' => $line, 'id' => $user->getKey(), 'email' => $managerEmail];
            }
        });

        foreach ($managers as $pending) {
            $this->linkRow($pending['line'], $result, function () use ($pending, $result): void {
                $manager = User::query()->whereRaw('LOWER(email) = ?', [mb_strtolower($pending['email'])])->first();
                if ($manager === null) {
                    $result->warn($pending['line'], __('imports.warnings.manager_not_found', ['email' => $pending['email']]));
                } elseif ($manager->getKey() === $pending['id']) {
                    $result->warn($pending['line'], __('imports.warnings.own_manager'));
                } else {
                    // A model update, so the activity log records the change.
                    User::query()->findOrFail($pending['id'])->update(['manager_id' => $manager->getKey()]);
                }
            });
        }

        return $result;
    }

    /**
     * @param  array<string, mixed>  $row
     * @return array{0: User, 1: string|null} the user and the manager e-mail to resolve later
     */
    private function createUser(array $row): array
    {
        $first = RelatedRecords::text($row['first_name'] ?? null, 'first_name', 255);
        $last = RelatedRecords::text($row['last_name'] ?? null, 'last_name', 255);
        $email = RelatedRecords::text($row['email'] ?? null, 'email', 255);
        foreach (['first_name' => $first, 'last_name' => $last, 'email' => $email] as $column => $value) {
            if ($value === null) {
                throw new RowImportException(__('imports.errors.missing_in', ['column' => $column]));
            }
        }
        if (filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
            throw new RowImportException(__('imports.errors.invalid.email', ['column' => 'email', 'value' => $email]));
        }
        if (User::query()->whereRaw('LOWER(email) = ?', [mb_strtolower($email)])->exists()) {
            throw new RowImportException(__('imports.errors.user_exists', ['email' => $email]));
        }

        $managerEmail = RelatedRecords::text($row['manager_email'] ?? null, 'manager_email', 255);
        $start = ValueParser::date($row['start_date'] ?? null, 'start_date');
        $end = ValueParser::date($row['end_date'] ?? null, 'end_date');
        if ($start !== null && $end !== null && $end < $start) {
            throw new RowImportException(__('imports.errors.end_before_start'));
        }

        $attributes = [
            'firstname' => $first,
            'lastname' => $last,
            'name' => trim("{$first} {$last}"),
            'email' => $email,
            'login_enabled' => false,
            'employee_num' => RelatedRecords::text($row['employee_number'] ?? null, 'employee_number', 191),
            'jobtitle' => RelatedRecords::text($row['job_title'] ?? null, 'job_title', 255),
            'phone' => RelatedRecords::text($row['phone'] ?? null, 'phone', 50),
            'mobile' => RelatedRecords::text($row['mobile'] ?? null, 'mobile', 50),
            'start_date' => $start,
            'end_date' => $end,
            'notes' => RelatedRecords::text($row['notes'] ?? null, 'notes', 10000),
            'locale' => $this->locale($row['locale'] ?? null),
        ];
        if (($department = RelatedRecords::text($row['department'] ?? null, 'department', 191)) !== null) {
            $attributes['department_id'] = RelatedRecords::findOrCreateByName(Department::class, $department)->getKey();
        }
        if (($locationId = $this->locationId($row['location'] ?? null)) !== null) {
            $attributes['location_id'] = $locationId;
        }

        return [User::query()->create($attributes), $managerEmail];
    }

    /** `de`, `en` or a language name in either language; blank means "use the default". */
    private function locale(mixed $value): ?string
    {
        $text = RelatedRecords::text($value, 'locale', 50);
        if ($text === null) {
            return null;
        }

        $locale = match (mb_strtolower($text)) {
            'de', 'deutsch', 'german' => 'de',
            'en', 'english', 'englisch' => 'en',
            default => null,
        };
        if ($locale === null || ! Locales::isSupported($locale)) {
            throw new RowImportException(__('imports.invalid_locale', ['column' => 'locale', 'value' => $text]));
        }

        return $locale;
    }
}
