<?php

namespace Tests\Feature\Import;

use App\Models\Department;
use App\Models\Location;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;
use RuntimeException;
use Spatie\Activitylog\Models\Activity;
use Tests\Concerns\MakesSpreadsheets;
use Tests\TestCase;

class UserImporterTest extends TestCase
{
    use MakesSpreadsheets;
    use RefreshDatabase;

    private function actor(array $permissions = ['import' => 1, 'users.create' => 1, 'users.view' => 1]): User
    {
        return User::factory()->withPermissions($permissions)->create(['login_enabled' => true]);
    }

    private function upload(array $rows, ?User $actor = null)
    {
        $header = ['first_name', 'last_name', 'email', 'department', 'location', 'manager_email', 'start_date'];
        $actor ??= $this->actor();

        return $this->actingAs($actor)->from('/app/users')
            ->post('/app/users/import', ['file' => $this->xlsx([$header, ...$rows])]);
    }

    public function test_creates_a_user_like_quick_create(): void
    {
        Mail::fake();
        Notification::fake();
        Department::factory()->create(['name' => 'IT']);

        $this->upload([['Ada', 'Lovelace', 'ada@example.com', 'it', 'Berlin', '', '01.02.2026']])
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 1 && $r['failed'] === []
                && $r['warnings'] === [['row' => 2, 'message' => 'location Berlin created at top level']]);

        $user = User::where('email', 'ada@example.com')->sole();
        $this->assertSame('Ada Lovelace', $user->name);
        $this->assertFalse($user->login_enabled);
        $this->assertNull($user->password);
        $this->assertSame('2026-02-01', $user->start_date->toDateString());
        $this->assertSame(1, Department::where('name', 'IT')->count());
        $this->assertSame(Department::where('name', 'IT')->value('id'), $user->department_id);
        $this->assertSame('Berlin', $user->location->name);
        Mail::assertNothingSent();
        Notification::assertNothingSent();
    }

    public function test_invalid_email_and_duplicates_fail_the_row(): void
    {
        User::factory()->create(['email' => 'taken@example.com']);

        $this->upload([
            ['A', 'One', 'not-an-email', '', '', '', ''],
            ['B', 'Two', 'TAKEN@example.com', '', '', '', ''],
            ['C', 'Three', 'new@example.com', '', '', '', ''],
            ['D', 'Four', ' New@example.com ', '', '', '', ''],
        ])->assertSessionHas('importResult', fn ($r) => $r['imported'] === 1
            && collect($r['failed'])->pluck('row')->all() === [2, 3, 5]
            && $r['failed'][0]['message'] === 'Invalid email in email: not-an-email.');

        $this->assertSame(1, User::where('email', 'new@example.com')->count());
    }

    public function test_manager_later_in_the_file_is_linked_and_unknown_manager_warns(): void
    {
        $this->upload([
            ['Emp', 'Loyee', 'emp@example.com', '', '', 'boss@example.com', ''],
            ['Boss', 'Man', 'boss@example.com', '', '', '', ''],
            ['Lost', 'One', 'lost@example.com', '', '', 'x@y.com', ''],
        ])->assertSessionHas('importResult', fn ($r) => $r['imported'] === 3 && $r['failed'] === []
            && $r['warnings'] === [['row' => 4, 'message' => 'manager x@y.com not found, left empty']]);

        $this->assertSame(User::where('email', 'boss@example.com')->value('id'), User::where('email', 'emp@example.com')->value('manager_id'));
        $this->assertNull(User::where('email', 'lost@example.com')->value('manager_id'));
    }

    public function test_the_manager_link_is_in_the_activity_log(): void
    {
        $this->upload([
            ['Emp', 'Loyee', 'emp@example.com', '', '', 'boss@example.com', ''],
            ['Boss', 'Man', 'boss@example.com', '', '', '', ''],
        ]);

        $emp = User::where('email', 'emp@example.com')->sole();
        $logged = Activity::query()->where('subject_type', $emp->getMorphClass())->where('subject_id', $emp->id)
            ->where('event', 'updated')->get();
        $this->assertCount(1, $logged);
        $this->assertSame(User::where('email', 'boss@example.com')->value('id'), $logged[0]->attribute_changes['attributes']['manager_id']);
    }

    public function test_an_unexpected_error_while_linking_a_manager_becomes_a_warning(): void
    {
        User::updating(function (User $u) {
            if ($u->isDirty('manager_id')) {
                throw new RuntimeException('boom');
            }
        });

        $this->upload([
            ['Emp', 'Loyee', 'emp@example.com', '', '', 'boss@example.com', ''],
            ['Boss', 'Man', 'boss@example.com', '', '', '', ''],
        ])->assertSessionHas('importResult', fn ($r) => $r['imported'] === 2 && $r['failed'] === []
            && $r['warnings'] === [['row' => 2, 'message' => 'references could not be linked (unexpected error), left empty']]);

        $this->assertNull(User::where('email', 'emp@example.com')->value('manager_id'));
    }

    public function test_location_path_and_ambiguous_location(): void
    {
        $a = Location::create(['name' => 'Building A']);
        $lager = Location::create(['name' => 'Lager', 'parent_id' => $a->id]);
        Location::create(['name' => 'Lager']);

        $this->upload([
            ['Ada', 'L', 'ada@example.com', '', 'Building A / Lager', '', ''],
            ['Bob', 'B', 'bob@example.com', '', 'Lager', '', ''],
        ])->assertSessionHas('importResult', fn ($r) => $r['imported'] === 1 && $r['warnings'] === []
            && $r['failed'] === [['row' => 3, 'message' => "Location Lager is ambiguous (2 matches); write it as a path like 'Building A / Lager'."]]);

        $this->assertSame($lager->id, User::where('email', 'ada@example.com')->value('location_id'));
    }

    public function test_a_location_path_with_an_empty_segment_fails_the_row(): void
    {
        $this->upload([
            ['Ada', 'L', 'ada@example.com', '', 'Gebäude A /', '', ''],
        ])->assertSessionHas('importResult', fn ($r) => $r['imported'] === 0
            && $r['failed'] === [['row' => 2, 'message' => 'Invalid location path in location: empty segment.']]);

        $this->assertSame(0, Location::count());
    }

    public function test_reimport_creates_nothing_twice(): void
    {
        $rows = [['Ada', 'Lovelace', 'ada@example.com', '', '', '', '']];
        $actor = $this->actor();
        $this->upload($rows, $actor);
        $before = User::count();

        $this->upload($rows, $actor)
            ->assertSessionHas('importResult', fn ($r) => $r['imported'] === 0 && count($r['failed']) === 1);
        $this->assertSame($before, User::count());
    }

    public function test_missing_required_column_rejects_the_file(): void
    {
        $this->actingAs($this->actor())->from('/app/users')
            ->post('/app/users/import', ['file' => $this->csvFile("first_name,last_name\nA,B\n")])
            ->assertSessionHasErrors('file');
        $this->assertSame(1, User::count());
    }

    public function test_template_download_and_permissions(): void
    {
        $this->actingAs($this->actor())->get('/app/users/import/template')->assertDownload('users-import-template.xlsx');
        $limited = $this->actor(['users.create' => 1]);
        $this->actingAs($limited)->get('/app/users/import/template')->assertForbidden();
        $this->actingAs($limited)->post('/app/users/import', ['file' => $this->csvFile("a\n1\n")])->assertForbidden();
    }

    public function test_index_passes_import_columns_only_to_those_who_may_import(): void
    {
        $this->actingAs($this->actor())->get('/app/users')->assertInertia(fn (Assert $p) => $p
            ->where('importColumns.0.name', 'first_name')
            ->where('importColumns', fn ($c) => collect($c)->firstWhere('name', 'email')['required'] === true)->etc());
        $this->actingAs($this->actor(['users.view' => 1, 'users.create' => 1]))->get('/app/users')
            ->assertInertia(fn (Assert $p) => $p->where('importColumns', [])->etc());
        $this->actingAs($this->actor(['users.view' => 1, 'import' => 1]))->get('/app/users')
            ->assertInertia(fn (Assert $p) => $p->where('importColumns', [])->etc());
    }

    public function test_all_columns_are_stored_and_end_before_start_fails(): void
    {
        $header = ['first_name', 'last_name', 'email', 'employee_number', 'job_title', 'phone', 'mobile', 'start_date', 'end_date', 'notes'];
        $this->actingAs($this->actor())->post('/app/users/import', ['file' => $this->xlsx([
            $header,
            ['Ada', 'L', 'ada@example.com', '007', 'Engineer', '+49 1', '+49 2', '2026-01-01', '31.12.2026', 'A note'],
            ['Bob', 'B', 'bob@example.com', '', '', '', '', '2026-05-01', '2026-04-01', ''],
        ])])->assertSessionHas('importResult', fn ($r) => $r['imported'] === 1 && collect($r['failed'])->pluck('row')->all() === [3]);

        $u = User::where('email', 'ada@example.com')->sole();
        $this->assertSame(['007', 'Engineer', '+49 1', '+49 2', '2026-01-01', '2026-12-31', 'A note'],
            [$u->employee_num, $u->jobtitle, $u->phone, $u->mobile, $u->start_date->toDateString(), $u->end_date->toDateString(), $u->notes]);
        $this->assertNull(User::where('email', 'bob@example.com')->first());
    }

    public function test_import_without_the_create_permission_is_forbidden(): void
    {
        $this->actingAs($this->actor(['import' => 1]))
            ->post('/app/users/import', ['file' => $this->csvFile("first_name,last_name,email\nA,B,a@b.de\n")])->assertForbidden();
        $this->assertSame(0, User::where('email', 'a@b.de')->count());
    }

    public function test_the_locale_column_accepts_codes_and_names_and_rejects_others(): void
    {
        $header = ['first_name', 'last_name', 'email', 'locale'];
        $this->actingAs($this->actor())->from('/app/users')->post('/app/users/import', ['file' => $this->xlsx([$header,
            ['A', 'One', 'a@example.com', 'en'],
            ['B', 'Two', 'b@example.com', 'Deutsch'],
            ['C', 'Three', 'c@example.com', ''],
            ['D', 'Four', 'd@example.com', 'fr'],
        ])])->assertSessionHas('importResult', fn ($r) => $r['imported'] === 3
            && $r['failed'] === [['row' => 5, 'message' => 'Invalid language in locale: fr.']]);

        $this->assertSame('en', User::where('email', 'a@example.com')->value('locale'));
        $this->assertSame('de', User::where('email', 'b@example.com')->value('locale'));
        $this->assertNull(User::where('email', 'c@example.com')->value('locale'));
        $this->assertSame(0, User::where('email', 'd@example.com')->count());
    }
}
