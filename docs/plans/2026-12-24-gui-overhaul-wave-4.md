# GUI overhaul, wave 4 (Verwaltung, Betrieb, Berichte) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the administration, operations and report pages onto the
one-card page language:
- users, including offboarding;
- departments, groups, status labels, custom fields and fieldsets;
- handovers;
- acceptances;
- reports.

**Architecture:**
- Waves 1–3 built `ListPage`, `DetailPage`, `FormPage`, `FormSection`,
  `PlainPage` and `DeleteAction`, and moved the asset, inventory and master
  data pages onto them.
- This wave makes four small additions to those scaffolds (Task 1). It
  builds no new scaffold.
- **Lists:** `AppLayout` and the icon cells give way to `ListPage` and the
  `DataTable` row menu.
- **Forms:** the `FormCard` stacks give way to `FormPage` with sections and
  the `SaveBar`.
- **Users and handovers** get a `DetailPage`.
- **Offboarding and the handover wizard** become task pages: a `FormPage`
  with a task bar.
- **Reports** become `PlainPage`s.
- The old `AppLayout` head path and `components/form/form-card.tsx` stay,
  because the wave 5 pages still use them.

**Tech Stack:**
- Frontend: Laravel 13, Inertia v2, React 19 and TypeScript, with
  `@noix-dev/brix-react`, `-core` and `-tokens` 1.8.0.
- Frontend tests: vitest with Testing Library and happy-dom.
- Backend tests: feature tests run with `php artisan test`.

**Spec:** `docs/specs/2026-12-23-gui-overhaul-design.md`. The relevant
sections are "List pages", "Detail pages", "Form pages", "Settings, auth and
other pages" and "Rollout waves" item 4. The mockup is in
`docs/specs/2026-12-23-gui-overhaul/mockup.html`.

**Reference pages:**
- For the list shape, read `pages/consumables/index.tsx`.
- For a list test with the row menu, read
  `pages/__tests__/master-data-index-actions.test.tsx`.
- For the detail shape, read `pages/accessories/show.tsx`. For the record
  avatar and the overview grid, also read `pages/assets/show.tsx`.
- For the form shape, read `pages/manufacturers/{manufacturer-form,create,edit}.tsx`
  and `pages/manufacturers/__tests__/manufacturer-form.test.tsx`.
- For a task page, read `pages/assets/bulk-checkout.tsx` and
  `pages/kits/checkout.tsx`.

**Scope:** wave 4 of the spec. Wave 5 gets its own plan.

## Global Constraints

- Run every command in ddev: `ddev exec pnpm …`, `ddev artisan …`,
  `ddev exec vendor/bin/…`.
- Keep the three Brix packages pinned to exactly `1.8.0`. Make no change to
  Brix. A gap is a finding for the report, not a local fork.
- Keep Brix's `noix` theme. Local CSS uses role tokens only, never hex values.
- Every user-visible string goes through `t()`.
  - Keys live in the PHP files `lang/{en,de}/*.php`.
  - Regenerate the JSON with `ddev artisan lang:export`; never edit
    `resources/js/lang/*.json` by hand.
  - Both languages stay complete.
  - The export format names PDF, Excel and CSV stay literal, as today.
- Code, comments, docs and commit messages name no other product. This is a
  public repository.
- **No backend change in this wave.**
  - No new props and no route change.
  - Every `store`, `update` and `destroy` keeps redirecting where it does
    today.
- **Lists** follow the spec's "List pages":
  - one card, with the hit count beside the title;
  - the name column first, in bold;
  - per-row actions only in the ⋯ menu (`rowActions`), with no icon buttons
    per row;
  - no "View" item wherever a row click already opens the record;
  - a row with no actions gets no menu trigger;
  - every list filter stays single-choice, in Brix's own look.
- **Detail pages** follow the spec's "Detail pages":
  - the overview tab comes first and opens by default;
  - a tab whose count is 0 shows no count;
  - Delete is last, red, and always asks first (`DeleteAction`).
- **Forms** follow the spec's "Form pages":
  - `FormPage` with its `SaveBar` (`persistent`, `single`, one "Speichern");
  - "Abbrechen" in the bar, and Discard while there are changes;
  - from 1024px up, the section heading and its hint sit on the left;
  - wide controls (name, notes, the permission matrix, long text areas) span
    both columns (`md:col-span-2`).
- **Task pages** (offboarding, the handover wizard) use `FormPage` with
  `action`. They have one named submit button in the task bar, and no
  Discard.
- `FormPage` owns the `<form>`. A page component inside it renders no
  `<form>` of its own.
- Tests are updated with the page they test, never dropped or weakened.
  - A test moves to the new shape.
  - A test changes only where the spec changes the behaviour (zero counts,
    the default tab, the title). The task says so wherever that happens.
- Use Conventional Commits, ending with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Commit only when the user has asked for commits in this run. Otherwise stage
  nothing and report.

## Review Focus

1. **A user delete that the server refuses.** This happens, for example, when
   the user still holds assets or deletes themself.
   - From the list's row menu and from the detail head, the refusal shows a
     toast: `errors.user`, or `users.delete_failed` when there is none.
   - It is never silent.
   - Tests: Tasks 1, 3 and 6.
2. **A viewer who may see a user but not manage them** (`canManage: false`).
   - The detail head has no Edit and no Delete.
   - Offboarding shows only with `canOffboard`.
   - A user with neither a name nor an email shows `users.fallback` as the
     title, `users.item_fallback` in the list's row menu, and today's
     fallback in the offboarding title.
   - Tests: Tasks 3, 6 and 7.
3. **The handover wizard on the task bar.**
   - Enter in a field on steps 1–3 never posts. It advances only when the
     step is complete.
   - Create stays disabled without a signature.
   - A server error jumps back to the step of the first bad field.
   - Tests: Task 8.
4. **A system status label.**
   - Its Delete in the row menu is disabled, with the reason
     `status_labels.delete_blocked` as its description.
   - It never asks.
   - Tests: Task 2.
5. **Offboarding with every row on Keep and login left enabled.**
   - The submit button is disabled, and Enter sends nothing.
   - The payload leaves Keep rows out, as today.
   - Tests: Task 7.

---

## File Structure

| File | Responsibility |
|---|---|
| `components/page/form-page.tsx` | Gains head `actions`, a task bar `action.before` slot, and the field-grid alignment fix |
| `components/page/delete-action.tsx` | Gains `onError` |
| `components/page/plain-page.tsx` | Gains an `eyebrow` override |
| `pages/{departments,groups,status-labels,custom-fields,custom-fieldsets}/index.tsx` | The five admin lists |
| `pages/{users,handovers,acceptances}/index.tsx` | The three other lists |
| `pages/{departments,groups,status-labels}/*-form.tsx`, `create.tsx`, `edit.tsx` | Admin forms |
| `pages/{custom-fields,custom-fieldsets}/*-form.tsx`, `create.tsx`, `edit.tsx` | Field forms |
| `pages/users/{user-form,create,edit,show}.tsx` | User form and detail |
| `pages/users/offboard.tsx` | Offboarding task page |
| `pages/handovers/{show,create,handover-wizard}.tsx` | Handover detail and wizard |
| `pages/reports/{index,show}.tsx` | Report overview and report |
| `pages/__tests__/master-data-index-actions.test.tsx` | The five admin list cases on the new shape |
| `pages/__tests__/index-permissions.test.tsx` | Deleted once empty; its cases move into the files above and `users/__tests__/index.test.tsx` / `handovers/__tests__/index.test.tsx` |

All paths are under `resources/js/` unless they start with `lang/` or
`docs/`.

---

### Task 0: Branch

- [ ] **Step 1:** From an up-to-date `main`, create `feat/gui-overhaul-wave-4`.
  Leave `.ddev/.env.local` unstaged; it is never committed.
- [ ] **Step 2:** Commit this plan:
  `docs: add the gui overhaul plan for wave 4`.

---

### Task 1: Scaffold additions and the label offset

Four pages need something the scaffolds do not offer yet. A wave 3 finding
also belongs here. In any `FormSection` row where a field sits beside the
image tile of a `FileField`, that field's label is pushed down. This is seen
on the consumable and manufacturer forms.

**Files:**
- Modify: `components/page/form-page.tsx`,
  `components/page/delete-action.tsx`, `components/page/plain-page.tsx`
- Test: `components/page/__tests__/` (the existing files for these three)

**Interfaces:**
- Produces:
  - `FormPageProps.actions?: ReactNode`, handed to `PageHead` `actions`.
  - `FormPageProps.action.before?: ReactNode`, drawn in the task bar
    directly before the submit button. Example: a wizard's Back.
  - `DeleteAction` prop `onError?: (errors: Record<string, string>) => void`,
    passed to `router.delete(url, { onError })`.
  - `PlainPageProps.eyebrow?: { label: string; href?: string }`. It replaces
    the default nav-group eyebrow when given.

- [ ] **Step 1: Find the cause of the label offset in a browser.**
  - Open a consumable edit form with an image at 1440px.
  - Inspect the field next to the image tile.
  - Write down which element stretches, and why: `FormSection`'s field grid,
    `FileField` or Brix `FormField`. Put this in the report.
  - If the cause is inside Brix, it is a finding for the report. In that
    case, fix only what is local (the grid's alignment).
- [ ] **Step 2: Write the failing tests:**
  - `form-page`: `draws head actions`. A button passed as `actions` renders
    inside the page head, next to the `h1`.
  - `form-page`: `draws the task bar's before slot ahead of the submit`. With
    `action={{ label: 'Next', before: <button type="button">Back</button> }}`,
    Back comes before Next in document order inside `[data-slot="task-bar"]`.
  - `form-page`: `aligns the fields to the top of their row`. This test
    asserts the fix from Step 1. If the fix is `items-start` on the field
    grid, the test checks it on `[data-slot="form-section"]`'s field grid.
    The browser check in Step 5 remains the proof.
  - `delete-action`: `hands a refusal to onError`. Confirm the question. Then
    `router.delete` is called with the url and an object whose `onError` is
    the given function.
  - `delete-action`: the existing tests stay as they are. Without `onError`,
    `router.delete` is still called with the url.
  - `plain-page`: `takes an eyebrow override`. With
    `eyebrow={{ label: 'Reports', href: '/app/reports' }}`, the eyebrow is a
    link to `/app/reports`. Without it, the nav group label shows as today.
- [ ] **Step 3: Run them to see them fail**
  Run: `ddev exec pnpm test resources/js/components/page`
  Expected: FAIL.
- [ ] **Step 4: Implement the four additions and the fix.**
- [ ] **Step 5: Check the fix in the browser.**
  - The consumable, manufacturer and accessory forms, at 1440px and at
    820px.
  - The label beside the image tile now sits level with its row neighbours.
  - Then run: `ddev exec pnpm test` and `ddev exec pnpm build`
  - Expected: PASS.
- [ ] **Step 6: Commit**
  `feat(ui): let form, plain and delete scaffolds carry head actions, a back slot and refusals`
  and, if the fix is separate,
  `fix(ui): keep form fields level beside an image tile`.

---

### Task 2: The five admin lists

These five lists share `master-data-index-actions.test.tsx`, so they move
together. Its wave 4 `describe.each(cases)` moves onto the wave 3 shape.

**Files:**
- Modify: `pages/{departments,groups,status-labels,custom-fields,custom-fieldsets}/index.tsx`
- Modify: `pages/__tests__/master-data-index-actions.test.tsx`
- Modify: `pages/__tests__/index-permissions.test.tsx`. Move its status label,
  custom field and fieldset cases into the file above. Its users and
  handovers cases move in Task 3.
- Modify: `pages/departments/__tests__/index.test.tsx` and
  `pages/groups/__tests__/index.test.tsx`, for the layout mock only.

**Interfaces:**
- Consumes: `ListPage` (with `notice`), and `DataTable` with `embedded`,
  `rowActions` and `rowLabel`.

**Each list:**
- `<ListPage title={…} breadcrumbs={…} count={meta.total} actions={…}>`, with
  today's title and breadcrumbs. Groups keep their Settings breadcrumb.
- **Head action:** the filled "＋ New …", with a lucide `Plus` icon, today's
  key and today's permission. Groups have no permission check, as today.
- **Row menu:**
  - Edit is an `href` to `/app/{slug}/{id}/edit`, shown only with
    `{perm}.edit`.
  - Delete is `danger`, shown only with `{perm}.delete`. It goes through
    today's confirm, with today's title and description.
  - Pass `rowActions` as `undefined` when the user has neither permission.
- **`rowLabel`** is the row's name. Status labels fall back to
  `t('status_labels.item_fallback')`.
- **`rowHref`** stays as today: the edit form, only with `{perm}.edit`.
- **The name column** comes first, with the name in bold (`font-semibold`).
  - Status labels keep the `StatusBadge` and the lock icon as the name's
    drawing, because the badge carries the status type.
- **Status labels:** a system label's Delete item gets `disabled: true` and
  `hint: t('status_labels.delete_blocked')` (Review Focus 4).
- **Groups:** the `errors.group` callout moves into `ListPage`'s `notice`.
- **Unchanged:** the other columns, the filters, and the departments'
  users-count link.

**Permission prefixes and slugs:**

| List | `{perm}` | `{slug}` |
|---|---|---|
| departments | `departments` | `departments` |
| groups | none (superuser route) | `groups` |
| status labels | `statuslabels` | `status-labels` |
| custom fields | `customfields` | `custom-fields` |
| fieldsets | `customfields` | `custom-fieldsets` |

- [ ] **Step 1: Rewrite the failing tests.** Move the five cases into a
  `describe.each` of the wave 3 shape, with these tests:
  - `has one heading, with New in the head`;
  - `names the row menu after the record`;
  - `deletes only after the question is confirmed`. The status label and
    group descriptions stay asserted.
  - `hides New, Edit and Delete without permissions`. Groups are skipped,
    because they have no permission check.
  - `opens the edit page when the row is activated with the edit
    permission`;
  - `offers only Edit with only the edit permission`. Groups are skipped
    here too.

  Rewrite `keeps the delete of a system label disabled, with the reason`
  against the menu:
  - open `Actions for Thing`;
  - the `menuitem` `Delete` is disabled;
  - its accessible description is
    `Used by handovers; can be renamed but not deleted`;
  - clicking it asks nothing.

  Keep the department users-count tests and the group callout tests, with
  the callout now inside the card.
- [ ] **Step 2: Run them to see them fail**
  Run: `ddev exec pnpm test resources/js/pages/__tests__ resources/js/pages/departments resources/js/pages/groups`
  Expected: FAIL.
- [ ] **Step 3: Migrate the five lists.**
- [ ] **Step 4: Run the suite and the build.** Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(admin): move the five administration lists to the page language`

---

### Task 3: Users, handovers and acceptances lists

**Files:**
- Modify: `pages/{users,handovers,acceptances}/index.tsx`
- Modify: `pages/users/__tests__/index.test.tsx` and
  `pages/acceptances/__tests__/index.test.tsx`
- Create: `pages/handovers/__tests__/index.test.tsx`
- Delete: `pages/__tests__/index-permissions.test.tsx`, once its last cases
  have moved here.
- Modify: `lang/{en,de}/acceptance.php`. Add
  `acceptance.index.copy_link_action` ("Copy link" / "Link kopieren") and
  `acceptance.index.send_again_action` ("Send again" / "Erneut senden").

**Interfaces:** as Task 2.

**Users:**
- **Head actions:** Import (as today), then the filled "＋ New user"
  (`users.create`).
- **Row menu:**
  - Edit, an `href`, shown only with `users.edit`.
  - Delete, `danger`, shown only with `users.delete`, through today's
    confirm.
  - On a refusal, `router.delete` keeps its `onError` toast
    (Review Focus 1).
  - There is no View item.
- **`rowLabel`:** `name ?? email ?? t('users.item_fallback')`.
- **`rowHref`:** `/app/users/{id}`, as today.
- **Name column:** the name in bold, with `—` when there is none.
- **Bulk:** "enable login" stays in the bulk bar, with today's
  `users.edit` check.

**Handovers:**
- **Columns:** the recipient column moves first. It shows the name in bold,
  with the kind label muted under it, as today. Then come type, signed at,
  assets and created by.
- **Head action:** the filled "＋ New handover" (`handovers.create`).
- **Row menu:**
  - Only Download PDF (`handover.page.download_pdf`), as an `href` to
    `pdf_url` with `download: true`.
  - It is there only when `pdf_ready && pdf_url`, so a row without a PDF
    has no trigger.
  - There is no View item.
- **`rowLabel`:** the recipient name.
- **`rowHref`:** `/app/handovers/{id}`, as today.

**Acceptances:**
- **Notice:** today's `acceptance.index.description` moves into `ListPage`'s
  `notice` as one muted line (`text-muted-foreground text-[13px]`).
- **Item column:** first. It shows the item name in bold, still a link when
  `item_url` is set, with the type label muted under it instead of the
  "Type:" prefix.
- **Row menu:**
  - Copy link (`copy_link_action`), only with `link`, with today's toasts.
  - Send again (`send_again_action`), only with `can_remind`, with today's
    `router.post`.
- **`rowLabel`:** `user_name ?? item_name`.
- **`rowHref`:** none, because there is no acceptance page.
- **Filter:** status, unchanged.

- [ ] **Step 1: Write the failing tests.**
  - **Users,** in `index.test.tsx`. Keep every current test, moved to the
    menu: the profile columns, the bulk tests and the import permission.
    Add or rewrite:
    - `has one heading, with New in the head`;
    - `names the row menu after the user, with a fallback`: a row with
      neither a name nor an email gives the trigger
      `Actions for {users.item_fallback}`;
    - `deletes only after the question is confirmed, and toasts a refusal`,
      through the menu (Review Focus 1);
    - `hides New, Edit and Delete without permissions`, moved from
      `index-permissions`;
    - `offers no View item`.
  - **Handovers,** in the new `index.test.tsx`:
    - `puts the recipient first, in bold, with the kind under it`;
    - `offers the PDF only when it is ready`: the menu item `Download PDF`
      has `href` set to `pdf_url` and a `download` attribute. A row with
      `pdf_ready: false` has no trigger.
    - `hides New handover without handovers.create`, and
      `shows New handover with handovers.create`, both moved.
  - **Acceptances:**
    - `has one heading, and the description inside the card`;
    - `copies the link and sends a reminder from the menu`: the existing
      test, moved to the menu. `router.post` is called with
      `/app/acceptances/r1/remind`.
    - `has no menu for an answered acceptance`: no `link` and no
      `can_remind` means no trigger.
- [ ] **Step 2: Run them to see them fail**
  Run: `ddev exec pnpm test resources/js/pages/users resources/js/pages/handovers resources/js/pages/acceptances resources/js/pages/__tests__`
  Expected: FAIL.
- [ ] **Step 3: Migrate the three lists, add the keys, and run
  `ddev artisan lang:export`.**
- [ ] **Step 4: Run the suite and the build.** Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(admin): move the user, handover and acceptance lists to the page language`

---

### Task 4: Department, group and status label forms

**Files:**
- Modify: `pages/departments/{department-form,create,edit}.tsx`
- Modify: `pages/groups/{group-form,create,edit}.tsx`
- Modify: `pages/status-labels/{status-label-form,create,edit}.tsx`
- Test: new `pages/departments/__tests__/department-form.test.tsx`,
  `pages/groups/__tests__/group-form.test.tsx` and
  `pages/status-labels/__tests__/status-label-form.test.tsx`

**Interfaces:**
- Consumes: `FormPage`, `FormSection`, `saveBarState` and
  `useRecordEyebrow`.
- **Form props:** each `…Form` takes `title`, `breadcrumbs`,
  `eyebrow: { label; href }` and `cancelHref`, next to today's props. This
  matches `ManufacturerForm`.
- **Create pages:** the eyebrow is `useRecordEyebrow()`, and Cancel goes to
  the list.
- **Edit pages:**
  - The eyebrow is `useRecordEyebrow(record.name)`, which links to the list.
  - Cancel also goes to the list. None of the three has a record page.
- **Titles and breadcrumbs** keep today's keys.

**Each form:**
- One `FormSection` per `FormCard` today, with the same title and
  description:
  - Department: `common.general`, then `common.notes`.
  - Group: `common.general` (name, notes), then `common.permissions` (with
    `groups.permissions_description`).
  - Status label: `common.general` (with `status_labels.system_description`
    on a system label), then `common.notes`.
- **Wide controls,** each in a `md:col-span-2` div: Name, Notes, and the
  group's `PermissionMatrix` with its error.
- **Save bar:**
  - `state={saveBarState({ processing, isDirty, hasErrors })}`;
  - `onDiscard={() => form.reset()}`;
  - the error text is `t('common.form_has_errors')`.
- **Removed:** the old button row and `history.back()`.
- **Submit:** unchanged (`form.put`, `form.post` or
  `form.submit(method, submitUrl)`, as today).

- [ ] **Step 1: Write the failing tests,** one file per form, with the
  `usePage` url mock of `manufacturer-form.test.tsx`. Each file has:
  - `renders every field` and `prefills from the given record`;
  - `has one Save and the section headings`;
  - `spans the wide controls`;
  - `cancels to the list`, on both create and edit;
  - `submits to the given url`: Save calls the method with `submitUrl`;
  - `discards changes`: Discard calls `reset`;
  - thin wiring tests for `create.tsx` and `edit.tsx`: the `h1` and the
    eyebrow link `/app/{slug}`.

  Status label only: `explains a system label`. With `system: true`, the
  general section shows `status_labels.system_description`. With `false`,
  it does not.
- [ ] **Step 2: Run them to see them fail**
  Run: `ddev exec pnpm test resources/js/pages/departments resources/js/pages/groups resources/js/pages/status-labels`
  Expected: FAIL.
- [ ] **Step 3: Migrate the three forms and their create and edit pages.**
- [ ] **Step 4: Run the suite and the build.** Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(admin): move the department, group and status label forms to the page language`

---

### Task 5: Custom field and fieldset forms

**Files:**
- Modify: `pages/custom-fields/{custom-field-form,create,edit}.tsx`
- Modify: `pages/custom-fieldsets/{custom-fieldset-form,create,edit}.tsx`
- Test: new `pages/custom-fields/__tests__/custom-field-form.test.tsx`, and
  the rewritten `pages/custom-fieldsets/__tests__/form.test.tsx`

**Interfaces:** as Task 4.

**Differences from Task 4:**
- **Custom field sections:**
  - `common.general`;
  - `custom_fields.behaviour`;
  - `custom_fields.display`, with today's description.
- **Custom field wide controls:**
  - the Name block, together with its "stored in" line;
  - the options text area and the help text.
- **Custom field logic:** the element and format logic stays exactly as
  today, including dropping a text-only format when leaving the text
  element.
- **Fieldset sections:** `common.general`, then `fieldsets.fields` with
  today's description.
- **Fieldset wide controls:** the Name, and the ordered field list. The "add
  field" select keeps its half width.

- [ ] **Step 1: Write the failing tests.** Write the Task 4 tests for both
  forms, plus:
  - Custom field: `shows the options only for a choice element`. Field
    values are there for `select`, `radio` and `checkbox`, and gone for
    `text`.
  - Custom field: `drops a text-only format when leaving text`. This keeps
    today's behaviour: switch the element and the format becomes `ANY`.
  - Custom field: `shows the regex field only for a custom regex`.
  - Fieldset: keep
    `lists the fields in order with their type, a required switch and ordering controls`.
  - Fieldset: `submits through the form`, changed to click `Save` instead of
    firing submit.
- [ ] **Step 2: Run them to see them fail**
  Run: `ddev exec pnpm test resources/js/pages/custom-fields resources/js/pages/custom-fieldsets`
  Expected: FAIL.
- [ ] **Step 3: Migrate both forms and their create and edit pages.**
- [ ] **Step 4: Run the suite and the build.** Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(admin): move the custom field and fieldset forms to the page language`

---

### Task 6: User form and user detail

**Files:**
- Modify: `pages/users/{user-form,create,edit,show}.tsx`
- Modify: `lang/{en,de}/users.php`. Add `users.employment` ("Employment" /
  "Beschäftigung").
- Test: `pages/users/__tests__/{user-form,edit,show}.test.tsx` (rewritten)

**Interfaces:**
- Consumes: `FormPage` with `actions` (Task 1), `DetailPage`,
  `DeleteAction` with `onError` (Task 1), `FactGrid` and `FactGroup`,
  `RecordAvatar`, and `initialsOf`.
- **`UserForm`** gains `title`, `breadcrumbs`, `eyebrow` and `cancelHref`,
  as in Task 4.

**User form:**
- **Sections:**
  - `common.general`. On create its description is
    `users.create_description`, which moves here from the page head.
  - `users.profile`.
  - `users.login_access`.
  - With `canAssign`: `nav.item.groups` (with `users.groups_description`)
    and `common.permissions` (with `users.permissions_description`).
- **Wide controls:** Notes, the groups select and the permission matrix, each
  with its error.
- **Create:** the eyebrow is `useRecordEyebrow()`. Cancel goes to
  `/app/users`.
- **Edit:**
  - The eyebrow is
    `useRecordEyebrow(user.name ?? user.email, `/app/users/${user.id}`)`.
  - Cancel goes to `/app/users/{id}`.
  - The head actions hold today's "Send password reset" button, only when
    there is an email.
- **Save bar:** as Task 4. The submit stays `form.submit(method, submitUrl)`,
  and the `canAssign` payload rule is unchanged.

**User detail**, on `DetailPage`:
- **Head:**
  - The title is `name ?? email ?? t('users.fallback')`.
  - The breadcrumbs are as today.
  - The eyebrow is `useRecordEyebrow(user.employee_num)`.
  - Leading is `RecordAvatar` with `initialsOf(title)`.
  - The badge is today's login badge.
- **Actions,** in this order:
  - Offboarding (outline), only with `canOffboard`;
  - Edit (filled), only with `users.edit && canManage`;
  - `DeleteAction`, only with `users.delete && canManage`. It uses today's
    `users.delete_this` question, and its `onError` toasts
    `errors.user ?? t('users.delete_failed')`.
- **No band, no signals, no activity:** a user has no state model and no
  history today.
- **Tabs,** with `listLabel={t('users.sections')}`:
  1. `overview` (`detail.overview`). It holds a `FactGrid` with three groups:
     - `common.general`: email, employee number, job title, department (a
       link), manager (a link), location;
     - `form.contact`: phone and mobile;
     - `users.employment`: start date and end date.

     The notes follow below the grid, multi-line, as on the accessory page.
  2. `assets`, with `count={user.assets_count}` and today's table.
  3. `licenses`, `accessories` and `consumables`, as today: present only
     when the prop is not null. Their counts are `licenses.length`,
     `accessories.length` and today's consumable quantity sum.
  4. `permissions`: today's groups and effective permissions.

  The tabs pass `label` and `count` separately; the `assets.tab_count` and
  `holdings.*` count labels are no longer used for the tab names.

- [ ] **Step 1: Write the failing tests.**
  - **`user-form.test.tsx`:** keep every current test. Change Save to come
    from the save bar. Add:
    - `has one Save and the section headings`;
    - `spans the wide controls`;
    - `discards changes`;
    - `cancels to the record on edit and to the list on create`.
  - **`edit.test.tsx`:**
    - `edit has one heading and sends a password reset from the head`;
    - `edit offers no password reset without an email`;
    - `create has one heading and explains the login email`, which now
      finds `users.create_description` as the general section's hint.
    - Plus `the edit eyebrow links to the user`.
  - **`show.test.tsx`:** keep the asset list, empty state, badges, groups and
    permissions, permission gating, `canManage`, manager link, offboarding,
    and asset link tests. Move them to the new shape, then:
    - `deletes only after the question is confirmed, and toasts a refusal`
      goes through `DeleteAction`. The confirm's yes leads to
      `router.delete` with an `onError`. Calling that `onError` with
      `{ user: 'Has assets' }` toasts `Has assets` (Review Focus 1).
    - `shows the user's main fields beside the tabs, with one heading`
      becomes `opens on the overview, with the main fields grouped`. The
      spec moves the side column into the first tab.
    - `shows a tab per section with its count, 0 included` becomes
      `shows a count only above zero`. A user with 2 assets and no licenses
      shows `2` on Assets and no count on Licenses. The spec hides zero
      counts.
    - `falls back to a generic title`: with neither a name nor an email, the
      `h1` is `users.fallback` (Review Focus 2).
- [ ] **Step 2: Run them to see them fail**
  Run: `ddev exec pnpm test resources/js/pages/users`
  Expected: FAIL.
- [ ] **Step 3: Migrate the form, create, edit and show. Add the key and run
  `ddev artisan lang:export`.**
- [ ] **Step 4: Run the suite and the build.** Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(admin): move the user form and the user page to the page language`

---

### Task 7: Offboarding

**Files:**
- Modify: `pages/users/offboard.tsx`
- Test: `pages/users/__tests__/offboard.test.tsx` (rewritten)

**Interfaces:**
- Consumes: `FormPage` with `action`, `FormSection`, `saveBarState` and
  `useRecordEyebrow`.

**The page**, on `FormPage` with `action`:
- **Head:**
  - The title is today's `users.offboard.title` with the name, which falls
    back as today.
  - The breadcrumbs are as today.
  - The eyebrow is `useRecordEyebrow(name, `/app/users/${user.id}`)`.
- **Department line:** today's department line (`users.offboard.department`
  or `no_department`) moves into a muted line at the top of the card body,
  above the first section. The `items` error sits under it.
- **One `FormSection` per module:**
  - The title is today's "Title (n)".
  - The fields side holds the set-all buttons, then the table, all in one
    `md:col-span-2` div. The table goes in an `overflow-x-auto` wrapper.
  - An empty module shows today's empty state.
- **Consumables:** today's read-only `HandedConsumables`, in its own section
  (`nav.item.consumables`).
- **Last section:** `users.offboard.heading`, with
  `users.offboard.description`. It holds today's conditional fields: transfer
  to, status and location, note, and disable login.
- **Task bar:**
  - The label is `submit_count` or `submit`, as today.
  - `disabled` is `chosen.length === 0 && !disable_login` (Review Focus 5).
  - Cancel goes to `/app/users/{id}`.
  - The state is `saveBarState({ processing, isDirty: false, hasErrors })`,
    and the error text is `t('common.form_has_errors')`.
- **Payload:** the transform and the `form.post` URL stay unchanged.

- [ ] **Step 1: Write the failing tests.** Keep all six current tests, moved
  to the new shape. Add:
  - `has one heading and an eyebrow back to the user`;
  - `keeps the submit disabled with nothing chosen` (Review Focus 5). Set
    every row to Keep and leave login enabled. The `Offboard` button is
    disabled, and a submit event on the form sends nothing.
  - `enables the submit once login is to be disabled`;
  - `cancels to the user`.
- [ ] **Step 2: Run them to see them fail**
  Run: `ddev exec pnpm test resources/js/pages/users/__tests__/offboard.test.tsx`
  Expected: FAIL.
- [ ] **Step 3: Migrate the page.**
- [ ] **Step 4: Run the suite and the build.** Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(admin): move offboarding to the page language`

---

### Task 8: Handover detail and wizard

**Files:**
- Modify: `pages/handovers/{show,create,handover-wizard}.tsx`
- Test: `pages/handovers/__tests__/{show,handover-wizard}.test.tsx`
  (rewritten)

**Interfaces:**
- Consumes: `DetailPage`, `FactGrid` and `FactGroup`, `FormPage` with
  `action.before` (Task 1), and `saveBarState`.
- **`HandoverWizard`** gains `title`, `breadcrumbs`, `eyebrow` and
  `cancelHref`, and renders the `FormPage` itself. `create.tsx` only passes
  props.

**Handover detail**, on `DetailPage`:
- **Head:**
  - The title is the recipient name. It is no longer
    `handover.resource.label`, because the spec says the title is the
    record's own name.
  - The breadcrumbs are as today.
  - The eyebrow is `useRecordEyebrow()`.
  - Leading is `RecordAvatar` with `initialsOf(recipient_name)`.
  - The badge is today's type badge.
- **Actions:**
  - When the PDF is ready: Download PDF, filled, as a plain `<a href>`, not
    an Inertia `Link`.
  - Otherwise: today's "generating" text.
- **No band, no signals, no activity.**
- **Tabs,** with `listLabel={t('handover.resource.label')}`:
  1. `overview`: a `FactGrid` with two groups.
     - `common.recipient`: recipient (with its kind), email, signed, created
       by.
     - `common.details`: accessories and condition notes, multi-line and in
       full, as today.
  2. `assets`, with `count={assets.length}` and today's table.

**Wizard**, on `FormPage` with `action`:
- **Head:**
  - The title is `handover.action.new`.
  - The breadcrumbs are as today.
  - The eyebrow is `useRecordEyebrow()`.
  - Cancel goes to `/app/handovers`.
- **Stepper:** today's `Stepper` sits at the top of the card body, above the
  sections.
- **One `FormSection` per step,** shown one at a time, with today's titles
  and fields:
  - the asset picker spans both columns;
  - on step 3, all three text areas span both columns;
  - on step 4, the review summary and the signature pad span both columns.
- **Task bar:**
  - The label is `common.next` on steps 1–3 and `handover.page.create` on
    step 4.
  - `disabled` is `!canNext` on steps 1–3, and an empty signature on step 4.
  - `before` holds Back: a ghost button with `type="button"`, disabled on
    step 1, with today's behaviour.
- **`onSubmit`:**
  - On steps 1–3 it prevents the default and advances one step. `FormPage`
    already blocks a disabled action.
  - On step 4 it posts as today, including the jump to the first bad
    field's step on error (Review Focus 3).
- **State:** `saveBarState({ processing, isDirty: false, hasErrors })`, with
  `t('common.form_has_errors')`.

- [ ] **Step 1: Write the failing tests.**
  - **`show.test.tsx`:** keep all four current tests, moved to the new
    shape. Change and add:
    - `shows the handover facts, its type and the PDF download`: the `h1`
      is now the recipient name, and the PDF link is an `<a>` with
      `pdf_url`.
    - `opens on the overview, with the assets in the second tab`.
  - **`handover-wizard.test.tsx`:** keep both current tests. Add:
    - `never posts before the review step`: on step 2 with a complete
      recipient, a submit event advances to step 3, and `post` was not
      called (Review Focus 3).
    - `keeps Next disabled until the step is complete`;
    - `keeps Create disabled without a signature`;
    - `goes back with Back, which sits before the submit`;
    - `jumps to the step of the first bad field`: `post`'s `onError` with
      `{ recipient_name: 'x' }` on step 4 shows step 2.
- [ ] **Step 2: Run them to see them fail**
  Run: `ddev exec pnpm test resources/js/pages/handovers`
  Expected: FAIL.
- [ ] **Step 3: Migrate the detail, the wizard and create.**
- [ ] **Step 4: Run the suite and the build.** Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(operations): move the handover page and wizard to the page language`

---

### Task 9: Reports

**Files:**
- Modify: `pages/reports/{index,show}.tsx`
- Test: `pages/reports/__tests__/{index,show}.test.tsx` (rewritten)

**Interfaces:**
- Consumes: `PlainPage` with `eyebrow` (Task 1), and `useRecordEyebrow`.

**Report overview**, on `PlainPage`:
- Today's title and breadcrumbs.
- **The reports:** one link per report, in today's grid, inside the card's
  padding.
  - Each link is a tile with a token border
    (`border-border hover:border-primary rounded-lg border p-4`), not a
    nested `Card`.
  - Each tile shows today's icon, label and description.

**Report**, on `PlainPage`:
- **Head:**
  - The title is `meta.label`. The breadcrumbs are as today.
  - The eyebrow is `useRecordEyebrow()`, which links to `/app/reports`.
- **Actions:** PDF, Excel and CSV, outline, with today's links.
- **Card body, in this order:**
  1. `meta.description` as a muted line;
  2. the filter form, with the fields and Apply and Reset as today, under a
     top border (`border-border border-t px-4 py-4`);
  3. the filter summary;
  4. the table, edge to edge under a line, with the totals row;
  5. the paging, under the table.
- **Filters:** they keep their own controls and the Apply button. They are a
  report form, not a list `FilterBar`, so the single-choice rule does not
  apply to them.

- [ ] **Step 1: Write the failing tests.**
  - **`index.test.tsx`:**
    - keep `renders a card per report linking to it`, renamed
      `renders a tile per report linking to it`;
    - add `has one heading, with the nav icon`.
  - **`show.test.tsx`:** keep all seven current tests. Change and add:
    - `puts the title and the exports in the page header, once`: the head
      now also has an eyebrow link to `/app/reports`.
    - `shows the report description inside the card`.
- [ ] **Step 2: Run them to see them fail**
  Run: `ddev exec pnpm test resources/js/pages/reports`
  Expected: FAIL.
- [ ] **Step 3: Migrate both pages.**
- [ ] **Step 4: Run the suite and the build.** Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(reports): move the report pages to the page language`

---

### Task 10: Wave check

- [ ] **Step 1: Full gate**
  - Run: `ddev exec pnpm test`, `ddev exec pnpm exec tsc --noEmit`,
    `ddev exec pnpm build`, `ddev artisan test` and
    `ddev exec vendor/bin/pint --test`.
  - Expected: all pass.
- [ ] **Step 2: Nothing old is left in the wave's folders**
  - Run: `grep -rn -E "layouts/app-layout|form/form-card|history\.back|size=\"icon\"|DetailLayout" resources/js/pages/{users,departments,groups,status-labels,custom-fields,custom-fieldsets,handovers,acceptances,reports} --include=*.tsx | grep -v __tests__`
  - Expected: no output, apart from the fieldset form's ordering buttons.
    Those are form controls, not row actions.
- [ ] **Step 3: Unused keys.** Grep every key that this wave stopped using:
  - `assets.edit_name`, `assets.delete_name` and `assets.view_name`;
  - `handover.page.view_for` and `handover.page.download_for`;
  - `acceptance.index.copy_link` and `acceptance.index.send_again`;
  - `assets.tab_count` and `holdings.*`.

  Remove a key only when nothing in `resources/js` or `app` uses it. Then run
  `ddev artisan lang:export`.
- [ ] **Step 4: Name check**
  - The diff and the commit messages name no other product.
- [ ] **Step 5: Browser check** in light and dark mode, at 1440px and at
  820px:
  - Every list: the head, the count, the row menu and the paging.
  - One create form and one edit form per record type, including the save
    bar after a change.
  - A user page: the tabs, a refused delete, and offboarding with a transfer.
  - The handover wizard end to end, then its detail and PDF.
  - Two reports, with a filter applied and an export link.

  Write down anything that looks off for the final review.

  Use temporary records named "ZZ Wave4 …". Delete them afterwards,
  together with any handover PDF they created.
- [ ] **Step 6: Report**
  - the gate output;
  - the browser findings, including the label-offset check from Task 1;
  - every gap in Brix found on the way.

---

## Decisions taken while planning (to check)

- **Scaffold additions (Task 1):** head actions on `FormPage`, a `before`
  slot in its task bar, `onError` on `DeleteAction`, and an eyebrow override
  on `PlainPage`. Each is a small prop on an existing wrapper, and none
  changes a page that does not pass it.
- **Page descriptions find a place inside the card,** because no scaffold
  has a description slot:
  - acceptances: the list notice;
  - users create: the general section's hint;
  - offboarding: a muted line above the sections;
  - a report: a muted line under the head.
- **Records with a page:** users and handovers are the only record types in
  this wave with a detail page.
  - User edit and offboarding link back to the user, through both the
    eyebrow and Cancel.
  - Every other edit form links back to its list, as in wave 3.
- **Users and handovers get no status band, signals or activity.** Neither
  has a state model, and neither receives a history today. The spec allows
  no new data.
- **The user page opens on the overview.** The facts move from the side
  column into the first tab, and zero counts are hidden. Two tests change
  for this reason; neither is weakened.
- **The handover title becomes the recipient,** with the type as a badge.
- **Handover rows offer only the PDF** in their menu, because a row click
  already opens the handover.
- **The status label name stays a `StatusBadge`,** because its colour dot is
  the status type. It is not drawn as plain bold text.
- **The handover wizard advances on submit** until the review step. Enter in
  a field therefore moves forward instead of posting. Today it posts a
  half-filled handover.
- **Report filters stay a form with Apply.** They are not a list filter bar.
- **The image-tile label offset** is fixed in Task 1, after its cause is
  found in a browser. If the cause is inside Brix, it goes into the report
  as a finding.
