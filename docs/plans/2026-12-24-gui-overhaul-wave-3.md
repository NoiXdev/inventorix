# GUI overhaul, wave 3 (Stammdaten) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the six "Stammdaten" record types onto the one-card page
language: manufacturers, suppliers, locations, categories, asset models and
depreciations. Each has a list page and a create and an edit form, and none
has a detail page.

**Architecture:**
- Waves 1 and 2 built `ListPage`, `FormPage` and `FormSection` on `PageCard`
  and `PageHead`, and moved the asset and inventory pages onto them. This
  wave adds no new scaffold.
- The lists swap `AppLayout` and their icon cells for `ListPage` and the
  `DataTable` row menu. The forms swap their `FormCard` stack and the button
  row for `FormPage` with sections and the `SaveBar`.
- The old `AppLayout` head path and `components/form/form-card.tsx` stay,
  because the pages of waves 4–5 still use them.

**Tech Stack:**
- Frontend: Laravel 13, Inertia v2, React 19 and TypeScript, with
  `@noix-dev/brix-react`, `-core` and `-tokens` 1.7.0.
- Frontend tests: vitest with Testing Library and happy-dom.
- Backend tests: feature tests run with `php artisan test`.

**Spec:** `docs/specs/2026-12-23-gui-overhaul-design.md` ("List pages", "Form
pages", "Rollout waves" item 3). The mockup is in
`docs/specs/2026-12-23-gui-overhaul/mockup.html`.

**Reference pages:**
- For the list shape, read `pages/consumables/index.tsx`.
- For the form shape, read `pages/consumables/{consumable-form,create,edit}.tsx`
  and `pages/consumables/__tests__/consumable-form.test.tsx`.
- For a list test with the row menu, read
  `pages/__tests__/items-index-actions.test.tsx`.

**Scope:** wave 3 of the spec. Waves 4 and 5 get their own plans.

## Global Constraints

- Run every command in ddev: `ddev exec pnpm …`, `ddev artisan …`,
  `ddev exec vendor/bin/…`.
- Keep the three Brix packages pinned to exactly `1.7.0`. Make no change to
  Brix. A gap is a finding for the report, not a local fork.
- Keep Brix's `noix` theme. Local CSS uses role tokens only, never hex values.
- Every user-visible string goes through `t()`.
  - Keys live in the PHP files `lang/{en,de}/*.php`.
  - Regenerate the JSON with `ddev artisan lang:export`; never edit
    `resources/js/lang/*.json` by hand.
  - Both languages stay complete.
- Code, comments, docs and commit messages name no other product. This is a
  public repository.
- **No backend change in this wave.**
  - No new props and no route change.
  - Every `store`, `update` and `destroy` keeps redirecting to its list.
- **Lists** follow the spec's "List pages":
  - one card;
  - the name column first, in bold;
  - per-row actions only in the ⋯ menu (`rowActions`), with no icon buttons
    per row;
  - every filter single-choice, in Brix's own look.
- **Forms** follow the spec's "Form pages":
  - `FormPage` with its `SaveBar` (`persistent`, `single`, one "Speichern");
  - "Abbrechen" in the bar, and Discard while there are changes;
  - from 1024px up, the section heading and its hint sit on the left;
  - wide controls (name, notes and the EULA text) span both columns
    (`md:col-span-2`).
- A file upload keeps today's submit: always `POST` with
  `forceFormData: true`, with `_method: 'put'` on edit and booleans sent as
  `'1'`/`'0'`.
- Tests are updated with the page they test, never dropped or weakened.
- Use Conventional Commits, ending with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Commit only when the user has asked for commits in this run. Otherwise stage
  nothing and report.

## Review Focus

1. **The location tree.**
   - In the default order each nesting level is indented by 16px. Sorted by a
     column, the server sends `depth: 0` and the list is flat.
   - Deleting a location from the row menu still asks with "N assets will keep
     pointing at it." when it has assets.
   - Tests: `locations/__tests__/index.test.tsx` (kept) and Task 2.
2. **A user who may view but not edit or delete.**
   - The rows are not links, because there is no detail page to open.
   - There is no row menu at all, rather than an empty one.
   - There is no New button.
   - Tests: Task 2.
3. **A location without a name** (the name is nullable).
   - The row menu trigger reads "Actions for {locations.item_fallback}".
   - The delete question uses `locations.delete_this`.
   - The edit eyebrow reads only "Standorte", with no dangling " · ".
   - Tests: Tasks 2 and 4.
4. **Removing the stored logo or image on edit, then saving.**
   - The request still carries `remove_image: '1'` and `_method: 'put'`
     through `forceFormData`.
   - Discard brings the stored image back.
   - Tests: Tasks 3–5.
5. **The depreciation floor value as a percentage.**
   - Switching the type to percentage relabels the field and caps it at 100.
     Switching back removes the cap.
   - The German create page still renders: `__tests__/administration-german.test.tsx`
     is kept.
   - Tests: Task 5.

---

## File Structure

| File | Responsibility |
|---|---|
| `lib/text.ts` | Gains `isFilled()`, which replaces five local copies of `filled` |
| `pages/{licenses,accessories,consumables,components,assets}/index.tsx` | Use `isFilled` from `lib/text` |
| `pages/{manufacturers,suppliers,locations,categories,asset-models,depreciations}/index.tsx` | The six lists |
| `pages/manufacturers/{manufacturer-form,create,edit}.tsx` | Manufacturer forms |
| `pages/suppliers/{supplier-form,create,edit}.tsx` | Supplier forms |
| `pages/locations/{location-form,create,edit}.tsx` | Location forms |
| `pages/categories/{category-form,create,edit}.tsx` | Category forms |
| `pages/asset-models/{asset-model-form,create,edit}.tsx` | Asset model forms |
| `pages/depreciations/{depreciation-form,create,edit}.tsx` | Depreciation forms |
| `pages/__tests__/master-data-index-actions.test.tsx` | The six list cases move onto the new shape; the wave 4 cases stay |
| `pages/__tests__/index-permissions.test.tsx` | Loses the six cases, which move into the file above |

All paths below `resources/js/` unless they start with `lang/` or `docs/`.

---

### Task 0: Branch

- [ ] **Step 1:** From an up-to-date `main`, create `feat/gui-overhaul-wave-3`.
  Leave `.ddev/.env.local` unstaged; it is never committed.
- [ ] **Step 2:** Commit this plan:
  `docs: add the gui overhaul plan for wave 3`.

---

### Task 1: One `isFilled` helper

Five lists carry the same local type guard, and the asset model list in
Task 2 would add a sixth copy.

**Files:**
- Modify: `lib/text.ts`
- Modify: `pages/{licenses,accessories,consumables,components,assets}/index.tsx`
- Test: `lib/__tests__/text.test.ts`

**Interfaces:**
- Produces: `isFilled(value: string | null | undefined): value is string`, in
  `lib/text.ts`. It is true for a string with more than blanks in it, the same
  as today's local `filled`.

- [ ] **Step 1: Write the failing test** `isFilled`:
  - `isFilled('Acme')` is true;
  - `isFilled('  ')`, `isFilled('')`, `isFilled(null)` and
    `isFilled(undefined)` are false;
  - `['a', null, ' ', 'b'].filter(isFilled)` equals `['a', 'b']`.
- [ ] **Step 2: Run it to see it fail**
  Run: `ddev exec pnpm test resources/js/lib`
  Expected: FAIL, because `isFilled` is not exported.
- [ ] **Step 3: Add `isFilled`.** Then delete the five local `filled`
  constants and import `isFilled` in their place. Call sites change only in
  the name.
- [ ] **Step 4: Run the suite and the build.**
  Run: `ddev exec pnpm test` and `ddev exec pnpm build`
  Expected: PASS, with no list test changed.
- [ ] **Step 5: Commit**
  `refactor(ui): share one isFilled helper across the lists`

---

### Task 2: The six lists

The six lists share two test files, so they move together.

**Files:**
- Modify: `pages/{manufacturers,suppliers,locations,categories,asset-models,depreciations}/index.tsx`
- Modify: `pages/__tests__/master-data-index-actions.test.tsx`
- Modify: `pages/__tests__/index-permissions.test.tsx`. Move the six cases
  into `master-data-index-actions.test.tsx`. The status label, custom field,
  fieldset, user and handover cases stay as they are, for wave 4.
- Modify: `pages/locations/__tests__/index.test.tsx` and
  `index-import.test.tsx`, for the layout mock only.

**Interfaces:**
- Consumes: `ListPage`, `DataTable` with `embedded`, `rowActions` and
  `rowLabel`, and `isFilled` (Task 1).

**Each list:**
- `<ListPage title={…} breadcrumbs={…} count={meta.total} actions={…}>`, with
  today's title and breadcrumbs.
- **Head actions,** in this order:
  - Import, on locations only, as today;
  - then the filled "＋ New …", last, with a lucide `Plus` icon and today's
    key and permission.
- **Row menu,** replacing today's icon cell:
  - Edit, as an `href` to `/app/{slug}/{id}/edit`, only with `{perm}.edit`;
  - Delete, `danger`, only with `{perm}.delete`, through today's confirm with
    today's title. On locations it also keeps today's description.
  - Pass `rowActions` as `undefined` when the user has neither permission.
- **`rowLabel`** is the row's name. Locations fall back to
  `t('locations.item_fallback')`.
- **`rowHref`** stays as today: the edit form, only with `{perm}.edit`.
- **The name column** comes first and shows the name in bold
  (`font-semibold`), next to today's small image.
  - Asset models get a muted second line: model number · manufacturer, joined
    with `isFilled`, and only when one of them is filled.
  - The other five get no second line, because their second keys are columns
    already.
  - Locations keep their depth indent on the same cell.
- **Unchanged:** the other columns, the filters and the import dialog.

**Permission prefixes and slugs:**

| List | `{perm}` | `{slug}` |
|---|---|---|
| manufacturers | `manufacturers` | `manufacturers` |
| suppliers | `suppliers` | `suppliers` |
| locations | `locations` | `locations` |
| categories | `categories` | `categories` |
| asset models | `models` | `asset-models` |
| depreciations | `depreciations` | `depreciations` |

- [ ] **Step 1: Rewrite the failing tests.** In
  `master-data-index-actions.test.tsx`, split the cases: the six wave 3 cases
  get a new `describe.each`, and the wave 4 cases keep today's `describe.each`.
  Update the `@/layouts/app-layout` mock so it draws no `<h1>` when
  `pageHeader={false}`, as `items-index-actions.test.tsx` does. Each wave 3
  case gets these tests:
  - `has one heading, with New in the head`: one `h1` with the title, and the
    New link to `/app/{slug}/create`.
  - `names the row menu after the record`: the trigger is
    `Actions for Thing`, and the menu holds Edit (`href`
    `/app/{slug}/r1/edit`) and Delete.
  - `deletes only after the question is confirmed`, through the menu. The
    question is named `Delete Thing?`. On locations, the question also shows
    `2 assets will keep pointing at it.` (Review Focus 1). Nothing is sent
    before the confirm.
  - `hides New, Edit and Delete without permissions`: there is no New link and
    no row menu trigger, and the row is not a link (Review Focus 2).

  Add a locations-only test, `falls back to a generic name`. A row with
  `name: null` gets the trigger `Actions for {fallback}`, where fallback is
  the English `locations.item_fallback` (Review Focus 3).

  Add an asset-models-only test, `shows the model number and manufacturer
  under the name`. It covers the two-part case, and also a row with neither
  filled, which shows no second line.
- [ ] **Step 2: Run them to see them fail**
  Run: `ddev exec pnpm test resources/js/pages/__tests__ resources/js/pages/locations`
  Expected: FAIL.
- [ ] **Step 3: Migrate the six lists.**
- [ ] **Step 4: Run the suite and the build.**
  Run: `ddev exec pnpm test` and `ddev exec pnpm build`
  Expected: PASS, and the kept location indent test still passes.
- [ ] **Step 5: Commit**
  `feat(master-data): move the six master data lists to the page language`

---

### Task 3: Manufacturer and supplier forms

**Files:**
- Modify: `pages/manufacturers/{manufacturer-form,create,edit}.tsx`
- Modify: `pages/suppliers/{supplier-form,create,edit}.tsx`
- Test: `pages/manufacturers/__tests__/manufacturer-form.test.tsx`
  (rewritten) and a new `pages/suppliers/__tests__/supplier-form.test.tsx`

**Interfaces:**
- Consumes: `FormPage`, `FormSection`, `saveBarState` and
  `useRecordEyebrow`.
- **Form props:** each `…Form` takes the props `ConsumableForm` takes:
  `title`, `breadcrumbs`, `eyebrow: { label; href }` and `cancelHref`, next to
  today's `initial`, `submitUrl`, `method` and option props.
- **Create pages:**
  - `eyebrow = useRecordEyebrow()`;
  - `cancelHref` is the list.
- **Edit pages:**
  - `eyebrow = useRecordEyebrow(record.name)`. It has no `href`, so it links
    to the list: there is no record page to link to.
  - `cancelHref` is also the list.
- **Titles and breadcrumbs** keep today's keys.

**Each form:**
- **One `FormSection` per `FormCard` today,** with the same title and
  description, in the same order:
  - Manufacturer: `common.general`, `manufacturers.links`,
    `manufacturers.support_contact`, `common.notes`.
  - Supplier: `common.general`, `common.address`, `form.contact`,
    `common.notes`.
- **Wide controls:** the Name and the Notes field each sit in a
  `md:col-span-2` div.
- **Save bar:**
  - `state={saveBarState({ processing, isDirty, hasErrors })}`;
  - `onDiscard={() => form.reset()}`;
  - the error text is `t('common.form_has_errors')`.
- **Removed:** the old button row (submit and `history.back()`).
- **Submit:** unchanged (`forceFormData`, `_method`, `remove_image`).

- [ ] **Step 1: Write the failing tests,** one file per record type. Mock
  `@inertiajs/react` with `usePage` returning `url: '/app/{slug}/create'`,
  as `consumable-form.test.tsx` does.
  - `renders every field`: keep the manufacturer test's label list, and add
    the supplier's own.
  - `prefills from the given record`: keep today's manufacturer assertions.
  - `shows the stored logo` and `starts empty when creating`: keep both.
  - `has one Save and the section headings`: exactly one button named
    `Save`, plus the four section headings.
  - `spans the wide controls`: Name and Notes each sit inside a
    `.md\:col-span-2`.
  - `cancels to the list`: the Cancel link has the `href` `/app/{slug}`, on
    both create and edit.
  - `sends the removal of the stored image`: on edit, remove the current
    image, then submit. `post` is called with `/app/{slug}/m1` and
    `{ forceFormData: true }`, and the transformed data carries
    `_method: 'put'` and `remove_image: '1'` (Review Focus 4).
  - `discards changes`: Discard calls `reset`.
  - **Thin wiring tests** for each `create.tsx` and `edit.tsx`:
    - the `h1` shows today's title;
    - the eyebrow link has the `href` `/app/{slug}`;
    - on edit, the eyebrow text contains the record's name.
- [ ] **Step 2: Run them to see them fail**
  Run: `ddev exec pnpm test resources/js/pages/manufacturers resources/js/pages/suppliers`
  Expected: FAIL.
- [ ] **Step 3: Migrate both forms and their create and edit pages.**
- [ ] **Step 4: Run the suite and the build.** Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(master-data): move the manufacturer and supplier forms to the page language`

---

### Task 4: Location and category forms

**Files:**
- Modify: `pages/locations/{location-form,create,edit}.tsx`
- Modify: `pages/categories/{category-form,create,edit}.tsx`
- Test: new `pages/locations/__tests__/location-form.test.tsx` and
  `pages/categories/__tests__/category-form.test.tsx`

**Interfaces:** as Task 3.

**Differences from Task 3:**
- **Location sections:** `common.general`, `common.address`,
  `locations.directory` (with today's description
  `locations.directory_description`), `common.notes`.
- **Location eyebrow:** `useRecordEyebrow(location.name)`. With no name, it
  reads only the nav label (Review Focus 3).
- **Category sections:** `common.general`, `categories.acceptance_eula` (with
  today's description), `common.notes`.
  - In the second section, the EULA text area (shown only while
    `use_default_eula` is off, as today) sits in a `md:col-span-2` div.
  - The switches stay in the two-column grid.

- [ ] **Step 1: Write the failing tests:**
  - All the Task 3 tests, for both forms.
  - Location only: `reads only the nav label without a name`. The edit page
    with `name: null` has an eyebrow whose text is exactly `Locations`.
  - Category only: `shows the EULA text only without the default EULA`. The
    text area is there with `use_default_eula: false` and gone with `true`,
    and it spans both columns when shown.
- [ ] **Step 2: Run them to see them fail**
  Run: `ddev exec pnpm test resources/js/pages/locations resources/js/pages/categories`
  Expected: FAIL.
- [ ] **Step 3: Migrate both forms and their create and edit pages.**
- [ ] **Step 4: Run the suite and the build.** Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(master-data): move the location and category forms to the page language`

---

### Task 5: Asset model and depreciation forms

**Files:**
- Modify: `pages/asset-models/{asset-model-form,create,edit}.tsx`
- Modify: `pages/depreciations/{depreciation-form,create,edit}.tsx`
- Modify: `__tests__/administration-german.test.tsx`, for the mock only. Its
  `usePage` gains `url: '/app/depreciations/create'`, because `FormPage` reads
  the URL for the nav icon.
- Test: new `pages/asset-models/__tests__/asset-model-form.test.tsx` and
  `pages/depreciations/__tests__/depreciation-form.test.tsx`

**Interfaces:** as Task 3.

**Differences from Task 3:**
- **Asset model sections:** `common.general`, `asset_models.lifecycle_stock`,
  `asset_models.options`, `common.notes`. The submit keeps `forceFormData`.
- **Depreciation sections:** `common.general`, then `depreciations.floor_value`
  with today's description.
  - It has no Notes and no file.
  - Its submit stays `form.submit(method, submitUrl)`.
  - Only the Name spans both columns.

- [ ] **Step 1: Write the failing tests:**
  - All the Task 3 tests that apply. Depreciations have no image, so the
    image tests do not apply to them.
  - Depreciation only: `relabels and caps the floor value as a percentage`
    (Review Focus 5).
    - With the type `amount`, the field is labelled with
      `depreciations.floor_value` and has no `max`.
    - With the type `percentage`, it is labelled with
      `depreciations.floor_value_percent` and has `max="100"`.
  - Keep `renders the depreciation form in German` in
    `administration-german.test.tsx`.
- [ ] **Step 2: Run them to see them fail**
  Run: `ddev exec pnpm test resources/js/pages/asset-models resources/js/pages/depreciations resources/js/__tests__`
  Expected: FAIL.
- [ ] **Step 3: Migrate both forms and their create and edit pages.**
- [ ] **Step 4: Run the suite and the build.** Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(master-data): move the asset model and depreciation forms to the page language`

---

### Task 6: Wave check

- [ ] **Step 1: Full gate**
  - Run: `ddev exec pnpm test`, `ddev exec pnpm exec tsc --noEmit`,
    `ddev exec pnpm build`, `ddev artisan test` and
    `ddev exec vendor/bin/pint --test`.
  - Expected: all pass.
- [ ] **Step 2: Nothing old is left in the six folders**
  - Run: `grep -rn -E "layouts/app-layout|form/form-card|history\.back|size=\"icon\"" resources/js/pages/{manufacturers,suppliers,locations,categories,asset-models,depreciations} --include=*.tsx | grep -v __tests__`
  - Expected: no output.
- [ ] **Step 3: Unused keys.** Grep every key that this wave stopped using:
  - `assets.edit_name` and `assets.delete_name` in the six folders;
  - any section title that was dropped.

  Remove a key only when nothing in `resources/js` or `app` uses it. Then run
  `ddev artisan lang:export`.
- [ ] **Step 4: Name check**
  - The diff and the commit messages name no other product.
- [ ] **Step 5: Browser check** in light and dark mode, at 1440px and below
  1024px:
  - each list: the head, the row menu and the paging;
  - one create form and one edit form per record type, including the Save bar
    after a change.

  Write down anything that looks off for the final review.
  Use temporary records named "ZZ Wave3 …", and delete them afterwards.
- [ ] **Step 6: Report**
  - the gate output;
  - the browser findings;
  - every gap in Brix found on the way.

---

## Decisions taken while planning (to check)

- **There are no detail pages.**
  - A row click opens the edit form, as today, and only with the edit
    permission.
  - The edit eyebrow and Cancel both lead to the list: there is no record
    page to go back to. Cancel used `history.back()` until now.
- **Delete stays in the row menu.**
  - The edit form gets no Delete, because the spec places Delete in the head
    of detail pages only.
  - None of the six `destroy` actions refuses, so there is no blocked reason
    to show.
- **The second line under the name** is only on asset models (model number ·
  manufacturer). The second keys of the other five lists are columns
  already.
- **`isFilled`** moves into `lib/text`, before a sixth copy appears. This
  closes a wave 2 follow-up.
- **`form-card.tsx` and the `AppLayout` head path stay** until waves 4 and 5
  have moved their pages.
