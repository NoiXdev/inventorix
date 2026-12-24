# GUI overhaul, wave 2 (Inventar) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the rest of the "Inventar" pages onto the one-card page language:
- the remaining asset pages (bulk checkout, bulk checkin, bulk edit, audit scan);
- licenses, accessories, consumables, components and kits (list, detail,
  create, edit, and kit checkout);
- the maintenance list.

**Architecture:**
- Wave 1 built the scaffolds `ListPage`, `DetailPage` and `FormPage` on
  `PageCard` and `PageHead`, and moved the asset pages onto them.
- This wave first adds the small building blocks the other record types need
  (Task 1): shared fact groups, a blocked-action signal, a Delete action for
  detail heads, a plain one-card page and a task bar for forms that do
  something other than save (Task 2).
- After that, each record type moves onto the scaffolds page by page.
- The old `AppLayout` head path stays for the pages of waves 3–5.

**Tech Stack:**
- Frontend: Laravel 13, Inertia v2, React 19 and TypeScript, with
  `@noix-dev/brix-react`, `-core` and `-tokens` 1.7.0.
- Frontend tests: vitest with Testing Library and happy-dom.
- Backend tests: feature tests run with `php artisan test`.

**Spec:** `docs/specs/2026-12-23-gui-overhaul-design.md`, with the mockup in
`docs/specs/2026-12-23-gui-overhaul/mockup.html`. Read both before starting,
and read the wave 1 plan `docs/plans/2026-12-24-gui-overhaul-wave-0-1.md`
(Tasks 3, 4, 6–8) for how the asset pages were moved.

**Scope:** wave 2 of the spec. Waves 3–5 get their own plans.

## Global Constraints

- Run every command in ddev: `ddev exec pnpm …`, `ddev artisan …`,
  `ddev exec vendor/bin/…`.
- Keep the three Brix packages pinned to exactly `1.7.0`. Make no change to
  Brix; a gap is a finding for the report, not a local fork.
- Keep Brix's `noix` theme. Local CSS uses role tokens only, never hex values.
- Every user-visible string goes through `t()`. Keys live in the PHP files
  `lang/{en,de}/*.php`; regenerate the JSON with `ddev artisan lang:export`,
  never edit `resources/js/lang/*.json` by hand. Both languages stay complete.
- Code, comments, docs and commit messages name no other product. This is a
  public repository.
- No backend change in this wave: no new props, no route change, and every
  `store`, `update` and `destroy` keeps redirecting where it does today.
- An action that applies to the record but is refused right now stays
  disabled with its reason (`DisabledReason`). Only actions that never apply
  disappear.
- Every filter stays single-choice and keeps Brix's own look.
- Each save form uses `FormPage` with its `SaveBar` (`persistent`, `single`,
  one "Speichern"). Pages that check out, check in or bulk-update use
  `FormPage` with the task bar from Task 2 instead (decided by the owner,
  2026-12-24, because Brix 1.7's `SaveBar` has no label of its own and cannot
  be disabled).
- Tab `value`s that exist today stay the same (`seats`, `checkouts`,
  `assignments`), so old `?tab=` links keep working. The overview tab is
  `overview`. History now lives in the activity bar, which is not tied to the
  URL, so `?tab=history` and `?tab=details` open the overview.
- A tab label carries no count in its text. The count goes into the
  `DetailTab.count`, which hides 0.
- Tests are updated with the page they test, never dropped or weakened.
- Use Conventional Commits, ending with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Commit only when the user has asked for commits in this run. Otherwise stage
  nothing and report.

## Review Focus

1. **A bulk page opened with nothing selected, or with more than
   `maxAssets`.** The task button is drawn, carries today's label and is
   disabled, as today. Pressing Enter in a field does not submit either.
   Tests are in Tasks 2 and 3.
2. **An old link with `?tab=seats` (or `checkouts`, `assignments`).** It still
   opens that tab, although the overview is now the default. An unknown value
   opens the overview. Tests are in Tasks 6–9.
3. **A stock item that is archived and has none left.** The signal row shows
   one reason, the same one the disabled checkout button gives (archived wins,
   as in today's `blocker`). An item with stock left and not archived shows no
   signal row. Tests are in Tasks 7–9.
4. **An accessory without a name.** The title, the avatar initials and the
   breadcrumb use `t('accessories.singular')`. They never show an empty
   string. Tests are in Task 7.
5. **Delete in the detail head, refused by the server** (a license with seats
   checked out, a stock item with units out: the server answers `back()` with
   an error). Nothing is sent before the question is confirmed. After a
   refusal the page stays where it is. Tests are in Task 1 (the action) and in
   Task 6 (the URL).

---

## File Structure

| File | Responsibility |
|---|---|
| `components/page/fact-group.tsx` (new) | `Fact`, `FactGroup` and `FactGrid`, lifted out of `pages/assets/show.tsx` |
| `components/page/delete-action.tsx` (new) | The red Delete button that always asks first, for detail heads |
| `components/page/plain-page.tsx` (new) | One card with the nav head, for pages that are neither list, detail nor form |
| `components/page/list-page.tsx` | Gains a `notice` slot |
| `components/page/detail-page.tsx` | One tab draws no tab bar; signal row tinted by its worst tone |
| `components/page/form-page.tsx` | Gains the task bar (`action` prop) |
| `components/page/page-head.tsx` | Screen-reader text for the count |
| `hooks/use-nav-entry.ts` (new) | `useNavEntry()` and `useRecordEyebrow()` |
| `lib/signals.ts` | `blocked` signal, `blockedSignal()`, `localToday()` |
| `lib/text.ts` | `initialsOf()` |
| `components/assets/bulk-asset-picker.tsx` | Gains a `bare` mode without its own card |
| `components/maintenances/maintenance-actions.ts` (new) | `useMaintenanceActions()`, shared by the row menu and the icon buttons |
| `pages/assets/{show,bulk-checkout,bulk-checkin,bulk-edit,audit-scan}.tsx` | Asset pages |
| `pages/{licenses,accessories,consumables,components,kits}/*.tsx` | The five record types |
| `pages/maintenances/index.tsx` | Maintenance list |

All paths below `resources/js/` unless they start with `lang/` or `tests/`.

---

### Task 0: Branch

- [ ] **Step 1:** From an up-to-date `main`, create `feat/gui-overhaul-wave-2`.
  Leave `.ddev/.env.local` unstaged; it is never committed.

---

### Task 1: Shared building blocks

**Files:**
- Create: `components/page/fact-group.tsx`, `components/page/delete-action.tsx`,
  `components/page/plain-page.tsx`, `hooks/use-nav-entry.ts`
- Modify: `components/page/list-page.tsx`, `detail-page.tsx`, `page-head.tsx`,
  `lib/signals.ts`, `lib/text.ts`, `pages/assets/show.tsx`
- Modify: `lang/{en,de}/detail.php`, `lang/{en,de}/common.php`
- Test: `components/page/__tests__/` (one file per new component, next to the
  existing scaffold tests), `hooks/__tests__/use-nav-entry.test.tsx`,
  `lib/__tests__/signals.test.ts`, `lib/__tests__/text.test.ts`,
  `pages/assets/__tests__/show.test.tsx`

**Interfaces:**
- Consumes: `ListPage`, `DetailPage`, `DetailTab`, `PageHead`, `IconTile`,
  `PageCard`, `navEntryFor`, `Signal`, `assetSignals`, `firstFilled` from
  wave 1.
- Produces:
  - `type Fact = DescriptionItem & { node?: ReactNode }`
  - `FactGroup({ title: string; items: Fact[] })`: exactly the component now
    in `pages/assets/show.tsx`
  - `FactGrid({ children: ReactNode })`: the `grid gap-x-8 gap-y-5 lg:grid-cols-2`
    wrapper around the groups
  - `initialsOf(title: string): string` in `lib/text.ts`: moved unchanged
  - `localToday(): string` in `lib/signals.ts`: moved unchanged
  - `Signal['key']` gains `'blocked'`; `blockedSignal(reason: string | null): Signal[]`
    returns `[]` for `null`, else one `{ key: 'blocked', tone: 'warning', text: reason }`
  - `useNavEntry(): NavEntry | null`, the nav entry of the current URL
    (`navEntryFor(url.split('?')[0])`), and
    `useRecordEyebrow(identifier?: string | null, href?: string): { label: string; href: string }`,
    where the label is the nav item's label plus `· identifier` when the
    identifier is filled, and `href` defaults to the nav item's `href`
  - `DeleteAction({ label: string; confirmTitle: string; url: string })`:
    a `Button variant="destructive"` that asks through `useConfirm`
    (`destructive: true`, `confirmLabel: t('common.delete')`) and then calls
    `router.delete(url)`
  - `PlainPage({ title: string; breadcrumbs: BreadcrumbItem[]; actions?: ReactNode; children: ReactNode })`:
    `AppLayout pageHeader={false}`, one `PageCard`, a `PageHead` with the nav
    icon tile and the nav group as eyebrow, like `ListPage`
  - `ListPage` gains `notice?: ReactNode`, drawn between the head and the
    import result
  - `DetailPage`: with exactly one entry in `tabs`, the panel is drawn without
    a tab bar

**What changes:**
- `ListPage` and `FormPage` use `useNavEntry()` instead of calling
  `navEntryFor` themselves.
- `SignalRow` tints the row by its worst tone: destructive (7 %) when any
  signal is `danger`, else warning (7 %). The `blocked` signal uses the `Ban`
  icon.
- `PageHead` keeps the visible count `aria-hidden` and adds a `sr-only` text
  `t('common.results_count', { count })` (en ":count entries", de
  ":count Einträge").
- Add `detail.overview` (en "Overview", de "Übersicht"). The asset detail
  keeps `assets.tab.overview`.
- **Asset detail backfill:**
  - `pages/assets/show.tsx` uses `FactGroup`, `FactGrid`, `initialsOf` and
    `localToday` from their new homes.
  - It gets `DeleteAction` last in the head, with `can('assets.delete')`,
    `confirmTitle={t('assets.delete_title')}` and `url=/app/assets/{id}`.
  - Parked from wave 1: the test "shows no signal row when nothing is due"
    sets `archived: false` and `next_audit_date: null`, so it passes for the
    right reason.

- [ ] **Step 1: Write the failing tests**
  - `blockedSignal(null)` is `[]`; `blockedSignal('None left')` is one
    `blocked` warning with that text.
  - `initialsOf('Dell Latitude 7440')` is `'DL'`; `initialsOf('Ölfilter')` is `'Ö'`.
  - `useRecordEyebrow('INV-1')` on `/app/licenses/5` gives
    `{ label: 'Licenses · INV-1', href: '/app/licenses' }`; with `null` the
    label is `'Licenses'`; with a second argument the href is that argument.
  - `DeleteAction` does not call `router.delete` before the question is
    confirmed, and calls it with the URL after (Review Focus 5).
  - `DetailPage` with one tab draws no `tablist` and shows the panel.
  - `SignalRow` with one `danger` signal carries the destructive tint.
  - `ListPage` draws `notice` under the head.
  - `PlainPage` draws one `h1`, the nav group eyebrow and its children.
  - The asset detail draws Delete last in the head only with `assets.delete`.
- [ ] **Step 2: Run them to see them fail**
  Run: `ddev exec pnpm test resources/js/components/page resources/js/lib resources/js/pages/assets`
  Expected: FAIL.
- [ ] **Step 3: Implement, then add the keys and run `ddev artisan lang:export`**
- [ ] **Step 4: Run the full suite and the build**
  ```bash
  ddev exec pnpm test
  ddev exec pnpm build
  ```
  Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(ui): add shared fact groups, delete action, plain page and blocked signal`

---

### Task 2: The task bar in `FormPage`

**Files:**
- Modify: `components/page/form-page.tsx`
- Test: `components/page/__tests__/form-page.test.tsx`

**Interfaces:**
- Consumes: `FormPage`, `SaveBarState` from wave 1.
- Produces: `FormPage` gains
  `action?: { label: string; disabled?: boolean }`.
  - Without `action`, nothing changes: the `SaveBar` is drawn.
  - With `action`, a task bar is drawn in place of the `SaveBar`. `onDiscard`
    becomes optional, because the task bar has no Discard.

**The task bar:**
- It sits at the foot of the card, sticky like the `SaveBar`: `sticky bottom-0`,
  `border-t`, `bg-card`, the same padding, role tokens only.
- From left to right:
  - on `state === 'error'`, the `error` text in `text-destructive`;
  - pushed right: Cancel (the same link as in the save bar), then one
    `Button type="submit"` with `action.label`,
    `loading={state === 'saving'}` and `disabled={action.disabled}`.
- When `action.disabled` is set, the form's `onSubmit` prevents the submit
  too, so Enter in a field does nothing (Review Focus 1). The existing guard
  against submitting while saving stays.

- [ ] **Step 1: Write the failing tests**
  - `draws the task button with its label in place of the save bar`: there is
    no 'Save' button.
  - `does not submit while the action is disabled`: neither a click nor
    `fireEvent.submit` on the form calls `onSubmit`.
  - `shows the error text on error`.
  - `keeps the save bar without an action`: the existing tests stay green.
- [ ] **Step 2: Run them to see them fail**
  Run: `ddev exec pnpm test resources/js/components/page`
  Expected: FAIL.
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run the suite and the build**
  Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(ui): let the form page end in a named task button`

---

### Task 3: Asset bulk pages

**Files:**
- Modify: `pages/assets/bulk-checkout.tsx`, `bulk-checkin.tsx`, `bulk-edit.tsx`
- Modify: `components/assets/bulk-asset-picker.tsx`
- Test: `pages/assets/__tests__/bulk-checkout.test.tsx`, `bulk-edit.test.tsx`,
  and a new `bulk-checkin.test.tsx` with the same shape as
  `bulk-checkout.test.tsx`

**Interfaces:**
- Consumes: `FormPage` with `action` (Task 2), `FormSection`, `saveBarState`,
  `useRecordEyebrow` (Task 1).
- Produces: `BulkAssetPicker` gains `bare?: boolean`. With it, the picker
  draws its content without its own `Card`, `CardHeader` and title, so it can
  sit inside a `FormSection`.

**Each bulk page:**
- `FormPage` with:
  - `title`: today's page title (`assets.bulk_checkout`, `assets.bulk_checkin`,
    `assets.bulk_edit`)
  - `eyebrow`: `useRecordEyebrow()`, which gives "↑ Assets" → `/app/assets`
  - `cancelHref`: `/app/assets`
  - `state`: `saveBarState({ processing, isDirty: false, hasErrors })`. A bulk
    page is never "dirty": nothing is lost by leaving it.
  - `error`: `t('assets.form.has_errors')` when there are errors
  - `action`: today's button label and today's disabled rule:
    - checkout: `${t('assets.checkout')} ${count || ''}`, disabled when
      `count === 0 || count > maxAssets`
    - checkin: `${t('assets.checkin')} ${count || ''}`, the same rule
    - edit: `${t('assets.bulk.update')} ${count || ''}`, the same rule
- **Two sections:**
  1. `t('common.assets')` with today's picker description as the hint, and the
     `bare` picker spanning both columns.
  2. Today's side card (`assets.field.check_out_to` with
     `assets.bulk.checkout_card`; `assets.checkin` with
     `assets.bulk.checkin_card`; `assets.bulk.changes` with
     `assets.bulk.changes_description`), its fields unchanged.
- The `skipped` notice and the "not found" hint stay inside the picker.

- [ ] **Step 1: Update the failing tests**
  - `submits through the task button`: pressing the button calls `post` (or
    `put` for bulk edit) with today's URL and the selected ids.
  - `disables the task button with nothing selected` and
    `with more than maxAssets` (Review Focus 1).
  - `cancels to the asset list`.
  - `draws the Assets section and the target section as headings`.
- [ ] **Step 2: Run them to see them fail**
  Run: `ddev exec pnpm test resources/js/pages/assets`
  Expected: FAIL.
- [ ] **Step 3: Migrate**
- [ ] **Step 4: Run the suite, the build and the bulk controller tests**
  ```bash
  ddev exec pnpm test
  ddev exec pnpm build
  ddev artisan test --filter=Bulk
  ```
  Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(assets): move the bulk pages to the form page`

---

### Task 4: Audit scan

**Files:**
- Modify: `pages/assets/audit-scan.tsx`
- Test: `pages/assets/__tests__/audit-scan.test.tsx`

**Interfaces:**
- Consumes: `PlainPage` (Task 1), `FormSection` (wave 1, used as a layout
  section here).

**What changes:**
- `PlainPage` with today's title `t('nav.item.audit')` and breadcrumbs. The
  eyebrow is the nav group of the audit entry ("Betrieb"), as `PlainPage`
  derives it.
- Today's two cards become two `FormSection`s in the same order and with the
  same titles and descriptions: `assets.audit.for_every`, then
  `assets.audit.scan`. Their content is unchanged.
- The scan logic, the focus handling and the result list stay as they are.

- [ ] **Step 1: Update the failing tests:** one `h1`; both section headings;
  the existing scan tests stay green.
- [ ] **Step 2: Run them to see them fail**
- [ ] **Step 3: Migrate**
- [ ] **Step 4: Run the suite and the build.** Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(assets): move the audit scan into one card`

---

### Task 5: Inventory lists

The five lists share one test file, so they move together.

**Files:**
- Modify: `pages/licenses/index.tsx`, `pages/accessories/index.tsx`,
  `pages/consumables/index.tsx`, `pages/components/index.tsx`,
  `pages/kits/index.tsx`
- Modify: `pages/__tests__/items-index-actions.test.tsx`
- Modify: `pages/__tests__/index-permissions.test.tsx`: move the accessories
  case into `items-index-actions.test.tsx`. The master data cases stay for
  wave 3.
- Modify: the five `__tests__/index-import.test.tsx`, for the new layout mock
  only

**Interfaces:**
- Consumes: `ListPage` and `DataTable embedded rowActions rowLabel`.

**Each list:**
- `<ListPage title={…} count={meta.total} breadcrumbs={…} actions={…}>` with
  today's title and breadcrumbs.
- **Head actions,** in this order: Import (where the page has it today), then
  the filled `＋ New …` with today's key and permission, last.
- **Row menu,** replacing today's icon cell:
  - Edit, as an `href`, only with `{section}.edit`
  - Delete, `danger`, only with `{section}.delete`, through today's confirm
    and today's confirm title
  - no "View": a click on the row opens the record
- `rowLabel` is the row's name (accessories fall back to
  `t('accessories.singular')`).
- **Columns:** the name column comes first and shows the name in bold, with a
  muted second line:
  - licenses: manufacturer · category
  - accessories, consumables, components: model number · manufacturer
  - kits: no second line

  The other columns stay as they are.
- Filters and the import dialog stay as they are.

- [ ] **Step 1: Rewrite the failing tests** in `items-index-actions.test.tsx`
  for all five cases:
  - Update the `@/layouts/app-layout` mock so it draws no `<h1>` when
    `pageHeader={false}`.
  - `has one heading, with New in the head`.
  - `names the row menu after the record`: the trigger is
    `Actions for Thing`; the menu has Edit (`href` `/app/{slug}/r1/edit`) and
    Delete.
  - `deletes only after the question is confirmed`, through the menu.
  - `hides New, Edit and Delete without permissions`: no New link, and no row
    menu at all when it would be empty.
- [ ] **Step 2: Run them to see them fail**
  Run: `ddev exec pnpm test resources/js/pages/__tests__ resources/js/pages/licenses resources/js/pages/accessories resources/js/pages/consumables resources/js/pages/components resources/js/pages/kits`
  Expected: FAIL.
- [ ] **Step 3: Migrate the five lists**
- [ ] **Step 4: Run the suite and the build.** Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(inventory): move the license, stock and kit lists to the page language`

---

### Task 6: License detail and forms

**Files:**
- Modify: `pages/licenses/show.tsx`, `license-form.tsx`, `create.tsx`, `edit.tsx`
- Modify: `lang/{en,de}/licenses.php`
- Test: `pages/licenses/__tests__/show.test.tsx`, a new
  `pages/licenses/__tests__/license-form.test.tsx`

**Interfaces:**
- Consumes: `DetailPage`, `StatusBand`, `FactGroup`, `FactGrid`, `initialsOf`,
  `DeleteAction`, `useRecordEyebrow` (Task 1); `FormPage`, `FormSection` and
  `saveBarState` (wave 1).

**Detail:**
- **Leading:** `RecordAvatar` with the initials of the name (a license has no
  picture).
- **Eyebrow:** `useRecordEyebrow()`, which gives "↑ Licenses" (a license has
  no identifier besides its name).
- **Badges:** `t('licenses.expired')` (danger) when `expiration_date` is
  before `localToday()` (both ISO `yyyy-mm-dd`, so a string comparison is
  enough). The free-seat badge moves into the band.
- **Actions:** Edit (`licenses.edit`, filled), then `DeleteAction`
  (`licenses.delete`, `confirmTitle={t('stock.delete_title', { name })}`,
  `/app/licenses/{id}`).
- **Band:** the state is `t('licenses.free_of', { free, seats })`, with the
  `AlertTriangle` and destructive ink when `low`. The action is today's
  `CheckoutDialog`, disabled with `t('licenses.no_free_seats')` when no seat
  is free.
- **No signal row.** The spec defines no signal window for licenses.
- **Main tabs:**
  1. `overview`, labelled `t('detail.overview')`: a `FactGrid` with
     - **General** (`common.general`): product key with today's show/hide
       control, category, manufacturer, licensed to, expiration date,
       termination date;
     - **Purchase** (`licenses.purchasing_term`): supplier, purchase date,
       purchase cost, order number, purchase order, depreciation;
     - **Seats** (`licenses.seats`): reassignable, maintained, minimum free
       seats, requestable.

     The notes, when set, sit full width under the grid.
  2. `seats`, labelled `t('licenses.seats')`, with `count: seats.length`: today's
     seat table, check-in included.
- **Activity:** History (`history.tab`).
- `licenses.tab_seats` is removed once nothing uses it.

**Forms:**
- `LicenseForm` renders `FormPage`, as `AssetForm` does. `create.tsx` and
  `edit.tsx` only pass `title`, `breadcrumbs`, `eyebrow` and `cancelHref`.
- Today's three cards become `FormSection`s with the same titles. The form's
  own buttons go away.
- **Eyebrow:** edit `useRecordEyebrow(license.name, /app/licenses/{id})`;
  create `useRecordEyebrow()`.
- **Title:** edit `t('licenses.edit_title', { name })`; create
  `t('licenses.new')`, as today.
- **`cancelHref`:** edit `/app/licenses/{id}`; create `/app/licenses`.
- `onDiscard` is `form.reset()`.

- [ ] **Step 1: Write the failing tests**
  - `shows the free seats in the status band, with the checkout action`.
  - `keeps checkout disabled with its reason when no seat is free`.
  - `opens the overview by default, and ?tab=seats opens the seats`
    (Review Focus 2).
  - `shows the seat count on the tab and no count for zero seats`.
  - `asks before deleting, then deletes /app/licenses/{id}` (Review Focus 5).
  - Form: `submits through the save bar` (`put` on edit, `post` on create, to
    today's URLs); `edit cancels to the license, create to the list`.
- [ ] **Step 2: Run them to see them fail**
  Run: `ddev exec pnpm test resources/js/pages/licenses`
  Expected: FAIL.
- [ ] **Step 3: Migrate, then add or remove keys and run `ddev artisan lang:export`**
- [ ] **Step 4: Run the suite, the build and the license controller tests**
  ```bash
  ddev exec pnpm test
  ddev exec pnpm build
  ddev artisan test --filter=License
  ```
  Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(licenses): move the license detail and forms to the page language`

---

### Task 7: Accessory detail and forms

**Files:**
- Modify: `pages/accessories/show.tsx`, `accessory-form.tsx`, `create.tsx`, `edit.tsx`
- Modify: `lang/{en,de}/stock.php`
- Test: `pages/accessories/__tests__/show.test.tsx`, a new
  `accessory-form.test.tsx`

**Interfaces:**
- Consumes: as Task 6, plus `blockedSignal` (Task 1).
- Produces: `stock.tab.checked_out` (en "Checked out", de "Ausgegeben"), used
  by Task 9 too.

**Detail:**
- **Title:** `accessory.name ?? t('accessories.singular')`, as today
  (Review Focus 4).
- **Leading:** `RecordAvatar` with `src={accessory.image_url}` and the
  initials of the title. The picture in the side column goes away.
- **Eyebrow:** `useRecordEyebrow()`.
- **Badges:** the availability badge
  (`stock.of_available`, danger with `AlertTriangle` when `low_stock`) and
  archived.
- **Actions:** today's `CheckoutDialog` (with its `DisabledReason`), Edit
  (filled), then `DeleteAction` (`accessories.delete`,
  `stock.delete_title`).
- **No band.** Accessories show stock, not a state.
- **Signals:** `blockedSignal(blocker)`, where `blocker` is today's rule,
  lifted out of `CheckoutDialog` so the dialog and the row share it:
  archived gives `accessories.archived_blocked`, none left gives
  `stock.none_left`, else `null` (Review Focus 3). The signal shows only with
  `can('accessories.checkout')`, because it explains a button the user sees.
- **Main tabs:**
  1. `overview`: a `FactGrid` with
     - **General**: category, manufacturer, model number, location;
     - **Stock** (`stock.stock`): quantity, minimum quantity, requestable;
     - **Purchase** (`stock.purchasing`): default supplier, default purchase
       cost.

     The notes sit full width under the grid.
  2. `checkouts`, `t('stock.tab.checked_out')`, with
     `count: checkouts.length`: today's checkout table with check-in.
- **Activity:** History.

**Forms:** as Task 6, with these values:
- sections: `common.general`, `stock.stock` (with `stock.stock_hint`),
  `stock.purchasing`, `common.notes`
- the submit keeps `forceFormData: true`
- the cancel button no longer calls `history.back()`; it links to
  `/app/accessories/{id}` on edit and to `/app/accessories` on create
- eyebrow, title and breadcrumbs as today's pages give them

- [ ] **Step 1: Write the failing tests**
  - `falls back to the singular for an accessory without a name`
    (Review Focus 4).
  - `shows one blocked reason for an archived accessory with none left`, and
    it is the archived reason (Review Focus 3).
  - `shows no signal row with stock left`.
  - `opens the overview by default, and ?tab=checkouts opens the checkouts`.
  - `asks before deleting`.
  - Form: `submits through the save bar with form data`;
    `cancel links to the accessory on edit`.
- [ ] **Step 2: Run them to see them fail**
- [ ] **Step 3: Migrate**
- [ ] **Step 4: Run the suite, the build and `ddev artisan test --filter=Accessor`.**
  Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(accessories): move the accessory detail and forms to the page language`

---

### Task 8: Consumable detail and forms

**Files:**
- Modify: `pages/consumables/show.tsx`, `consumable-form.tsx`, `create.tsx`, `edit.tsx`
- Modify: `lang/{en,de}/consumables.php`
- Test: `pages/consumables/__tests__/show.test.tsx`, a new
  `consumable-form.test.tsx`

**Interfaces:** as Task 7.

**Same shape as Task 7, with these differences:**
- **Badges:** `stock.of_left` instead of `stock.of_available`, and archived.
- **Blocker:** archived gives `consumables.archived_blocked`, none left gives
  `stock.none_left`.
- **Overview groups:**
  - **General:** category, manufacturer, model number, item number, location.
  - **Stock:** quantity, minimum quantity, requestable.
  - **Purchase:** supplier, purchase date, purchase cost, order number.
- **Second tab:** `assignments`, labelled `consumables.tab.handed` (new: en
  "Handed out", de "Ausgehändigt"), with `count: consumable.handed_out`.
- **Delete:** `consumables.delete`.
- **Forms:** sections `common.general`, `stock.stock`, `stock.purchasing`,
  `common.notes`, with `forceFormData: true`.
- `consumables.tab_handed` is removed once nothing uses it.

- [ ] **Step 1–5** as Task 7: the blocked-reason test (Review Focus 3), the
  `?tab=assignments` test (Review Focus 2), the delete test and the form
  tests.
  Commit: `feat(consumables): move the consumable detail and forms to the page language`

---

### Task 9: Component detail and forms

**Files:**
- Modify: `pages/components/show.tsx`, `component-form.tsx`, `create.tsx`, `edit.tsx`
- Test: `pages/components/__tests__/show.test.tsx`, a new
  `component-form.test.tsx`

**Interfaces:** as Task 7.

**Same shape as Task 7, with these differences:**
- **Badges:** `stock.of_available` only. A component has no archived flag.
- **Blocker:** none left gives `stock.none_left`, else `null`.
- **Overview groups:**
  - **General:** category, manufacturer, model number, serial number, location.
  - **Stock:** available quantity (`remaining / qty`), minimum quantity.
  - **Purchase:** supplier, purchase date, purchase cost, order number.
- **Second tab:** `checkouts`, `stock.tab.checked_out`, with
  `count: checkouts.length`. `ComponentCheckinDialog` stays as it is.
- **Delete:** `components.delete`.
- **Forms:** sections `common.general`, `stock.stock`, `stock.purchasing`,
  `common.notes`, with `forceFormData: true`.
- `stock.checked_out_tab` is removed once nothing uses it.

- [ ] **Step 1–5** as Task 7.
  Commit: `feat(components): move the component detail and forms to the page language`

---

### Task 10: Kit detail, forms and checkout

**Files:**
- Modify: `pages/kits/show.tsx`, `kit-form.tsx`, `create.tsx`, `edit.tsx`, `checkout.tsx`
- Modify: `lang/{en,de}/kits.php`
- Test: `pages/kits/__tests__/show.test.tsx`, `checkout.test.tsx`, a new
  `kit-form.test.tsx`

**Interfaces:**
- Consumes: Task 1 blocks, `FormPage` with `action` (Task 2).

**Detail:**
- **Leading:** `RecordAvatar` with the initials of the name.
- **Eyebrow:** `useRecordEyebrow()`.
- **Actions:** Edit (filled), then `DeleteAction` (`kits.delete`,
  `kits.delete_title`).
- **Band** (a kit is checked out as a whole):
  - The state says how many lines can still be handed out:
    - `kits.band.ready` (en "All :count items available", de
      "Alle :count Positionen verfügbar") when every line is `available`;
    - otherwise `kits.band.missing` (en ":missing of :count items no longer
      exist", de ":missing von :count Positionen gibt es nicht mehr").
  - The action is today's "Kit ausgeben" link, with `kits.checkout`, unchanged.
    The checkout page keeps blocking an incomplete kit, as today.
  - A kit without lines shows `kits.empty` as the state and no action.
- **Tabs:** one tab, `overview`: today's contents table, with the notes full
  width under it. `DetailPage` draws one tab without a tab bar (Task 1).
- No activity block: kits have no history today.

**Forms:** as Task 6, with the sections `kits.general` and `kits.contents`
(with `kits.contents_desc`). Cancel links to `/app/kits/{id}` on edit and to
`/app/kits` on create.

**Checkout** (`checkout.tsx`):
- `FormPage` with the title `t('kits.checkout_title', { name })`, eyebrow
  `useRecordEyebrow(kit.name, /app/kits/{id})`, cancel `/app/kits/{id}`.
- `action`: `t('kits.checkout_kit')`, disabled when
  `blocked.length > 0 || !complete`, as today.
- Sections:
  1. `t('kits.contents')`: today's per-line cards turned into one row per line
     (name × qty, stock hint, its fields) inside the section, and today's
     blocked `Callout` above them.
  2. `t('kits.checkout')` with `kits.checkout_desc`: today's user field and
     note.

- [ ] **Step 1: Write the failing tests**
  - `says all items are available in the band`, and
    `says how many items no longer exist`.
  - `draws the contents without a tab bar`.
  - `asks before deleting the kit`.
  - Checkout: `disables the task button while the kit is blocked`;
    `submits to /app/kits/{id}/checkout`.
  - Form: `submits through the save bar`; cancel targets.
- [ ] **Step 2: Run them to see them fail**
- [ ] **Step 3: Migrate, add the keys, run `ddev artisan lang:export`**
- [ ] **Step 4: Run the suite, the build and `ddev artisan test --filter=Kit`.**
  Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(kits): move the kit detail, forms and checkout to the page language`

---

### Task 11: Maintenance list

**Files:**
- Create: `components/maintenances/maintenance-actions.ts`
- Modify: `components/maintenances/maintenance-row-actions.tsx`,
  `pages/maintenances/index.tsx`
- Modify: `lang/{en,de}/maintenances.php`
- Test: `pages/maintenances/__tests__/index.test.tsx`

**Interfaces:**
- Consumes: `ListPage` with `notice` (Task 1), `DataTable embedded rowActions`.
- Produces:
  `useMaintenanceActions(onEdit: (row: MaintenanceRow) => void): { menu: (row: MaintenanceRow) => RowMenuAction[]; complete: (row) => void; reopen: (row) => void; remove: (row) => Promise<void> }`.
  The handlers are today's, unchanged: the `router.post` with its
  `notify.error`, and the confirmed `router.delete`.

**What changes:**
- `MaintenanceRowActions`, still used by the asset detail's maintenance tab,
  draws its icon buttons from the same hook, so the two cannot drift apart.
- **The list:**
  - `ListPage` with `title={t('nav.item.maintenances')}` and
    `count={meta.total}`.
  - The head action is `＋ t('maintenances.new')`, filled, opening today's
    dialog.
  - `notice`: today's total cost line, `t('maintenances.total_cost', …)`.
  - The table is `embedded`, with `rowActions={menu}` and `rowLabel` set to the
    row's title. Its entries:
    - Edit
    - Complete (`maintenances.action.complete`, new: en "Mark completed",
      de "Als erledigt markieren") or Reopen (`maintenances.action.reopen`,
      new: en "Reopen", de "Wieder öffnen"), each with `maintenances.edit`
    - Delete, `danger`, with `maintenances.delete`
  - The asset cell keeps its link. There is no `rowHref`, because a
    maintenance has no page of its own.
  - The date pickers stay in the table's `toolbar`, and their chips stay in
    `toolbarFilters`.

- [ ] **Step 1: Update the failing tests**
  - `opens the row menu for "Actions for {title}"` with Edit, Complete and
    Delete for an open maintenance, and Reopen for a completed one.
  - `shows the total cost under the head`.
  - `keeps the date filters working`: the existing test stays green.
- [ ] **Step 2: Run them to see them fail**
- [ ] **Step 3: Implement, add the keys, run `ddev artisan lang:export`**
- [ ] **Step 4: Run the suite, the build and `ddev artisan test --filter=Maintenance`.**
  Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(maintenances): move the maintenance list to the page language`

---

### Task 12: Wave check

- [ ] **Step 1: Full gate**
  ```bash
  ddev exec pnpm test
  ddev exec pnpm build
  ddev artisan test
  ddev exec vendor/bin/pint --test
  ```
  Expected: all pass.
- [ ] **Step 2: Name check.** Grep every file changed against `main`, and every
  commit message, for the names of the reference product, with the pattern
  kept outside this repository. Expected: no match.
- [ ] **Step 3: Dead code.** `components/form/form-card.tsx` and
  `DetailLayout` are still used by waves 3–5; check that nothing in the wave 2
  pages imports them any more. Expected: no match under `pages/assets`,
  `licenses`, `accessories`, `consumables`, `components`, `kits`,
  `maintenances`.
- [ ] **Step 4: Browser check.** In light and dark mode, open:
  - a license with seats checked out;
  - an archived accessory with none left;
  - a kit with a deleted line, and its checkout;
  - bulk checkout with three assets selected;
  - the maintenance list.

  Compare them with `mockup.html` (Liste, Detail, Formular). Expected: the
  same bands in the same order.
- [ ] **Step 5: Report.** List the pages now on the scaffolds, and anything
  that deviates from the spec, with the reason. Include the Brix finding:
  `SaveBar` has no label and no disabled state of its own, which is why the
  task bar exists.

---

## Decisions taken while planning (to check)

- **Task pages end in a named button**, not in the `SaveBar` (owner,
  2026-12-24). This is a deviation from the spec's form section until Brix
  can label the `SaveBar`.
- **Delete in the detail head** comes for every wave 2 record type and is
  added to the asset detail too. The spec asks for it, and wave 1 left it out.
  Every `destroy` already redirects to its list, and the license, accessory
  and component guards answer with `back()` and an error.
- **The overview is the first tab everywhere**, also where the seats or
  checkouts opened first until now. Old `?tab=` values keep working.
- **Licenses get a band (free seats) but no signal row.** The spec names no
  window for license expiry, and an expired license already shows a badge.
- **The kit band** counts the available lines. The checkout link stays
  enabled, because the checkout page already explains a blocked kit.
- **Stock pages show the blocked reason as a signal** only to users who may
  check out, because the signal explains the disabled button they see.
- **Bulk pages are never "dirty"**, so they draw no Discard and the task bar
  never says "unsaved changes".
