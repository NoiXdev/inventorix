# GUI overhaul, waves 0 and 1 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move Inventorix to Brix 1.7.0 and build the one-card page language,
with the asset list, detail, create and edit pages as the pilot.

**Architecture:**
- Three page scaffolds sit on top of the existing `AppLayout`: `ListPage`,
  `DetailPage` and `FormPage`. They share two primitives, `PageCard` and
  `PageHead`.
- `AppLayout` gets a flag that leaves its own header out, so old and new pages
  can live side by side until wave 5.
- The asset pages move onto the scaffolds.
- The sidebar gains foldable groups and the "Stammdaten" split.
- The appearance control gains Brix's density groups.

**Tech Stack:**
- Frontend: Laravel 13, Inertia v2, React 19 and TypeScript, with
  `@noix-dev/brix-react`, `-core` and `-tokens` 1.7.0.
- Frontend tests: vitest with Testing Library and happy-dom.
- Backend tests: PHPUnit-style feature tests, run with `php artisan test`.

**Spec:** `docs/specs/2026-12-23-gui-overhaul-design.md`, with the mockup in
`docs/specs/2026-12-23-gui-overhaul/mockup.html`. Read both before starting.

**Scope:** waves 0 and 1 of the spec. Waves 2–5 get their own plans once these
scaffolds have landed.

## Global Constraints

- Run every command in ddev: `ddev exec pnpm …`, `ddev artisan …`,
  `ddev exec vendor/bin/…`.
- Pin all three Brix packages to exactly `1.7.0`, with no range.
- Keep Brix's `noix` theme. Add no new palette, theme or accent set. Local CSS
  uses role tokens only (`--muted`, `--card`, `--border`, `--accent-tint`,
  `--primary`, …), never hex values.
- Every user-visible string goes through `t()`, with keys in both
  `resources/js/lang/de.json` and `en.json`.
- Code, comments, docs and commit messages name no other product. This is a
  public repository.
- Do not change backend write paths. `store` and `update` keep redirecting where
  they do today.
- The only new backend data is the read-only additions the spec names:
  `signalWindows` and the status `type` in `statusNav`.
- Keep refused actions that apply to a record disabled, with their reason
  (`checkoutBlocker` with `DisabledReason`).
- Every filter stays single-choice and keeps Brix's own look.
- Each `SaveBar` is `persistent` and `single`, with no "save and close".
- The project has no PHPStan in `composer.json`; Pint is the PHP gate.
- Use Conventional Commits, ending with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Commit only when the user has asked for commits in this run. Otherwise stage
  nothing and report.

## Review Focus

1. **An asset without a name.** The title, avatar initials and eyebrow fall
   back to the model name, then the asset tag, then `t('common.asset')`. They
   never show an empty string. Tests are in Task 6.
2. **An unknown `?tab=` in the URL** (an old link, a tab the user may no longer
   see). The detail page opens the first tab and never shows a blank panel.
   Tests are in Task 4.
3. **Empty `lead_days` in the warranty settings.** The warranty window is 0, so
   only an ended warranty signals, and the page does not crash on `max([])`.
   Tests are in Task 5.
4. **A folded nav group that holds the current page.** On landing on a page,
   its group opens, even if the user folded it earlier. Groups the user folded
   that do not hold the page stay folded. Tests are in Task 9.
5. **Switching a detail tab, then pressing Back.** The tab is kept in the URL
   through Inertia's client-side `router.replace`, not raw
   `history.replaceState`, so Inertia's page state in `history.state` stays
   intact and other query params survive. Tests are in Task 4.

---

## File Structure

| File | Responsibility |
|---|---|
| `resources/js/components/page/page-card.tsx` | The one card a page lives in: `PageCard` |
| `resources/js/components/page/page-head.tsx` | `PageHead`, `IconTile` |
| `resources/js/components/page/list-page.tsx` | `ListPage` scaffold |
| `resources/js/components/page/detail-page.tsx` | `DetailPage`, `StatusBand`, `SignalRow` |
| `resources/js/components/page/form-page.tsx` | `FormPage`, `FormSection`, `saveBarState()` |
| `resources/js/hooks/use-detail-tab.ts` | The active tab, kept in `?tab=` |
| `resources/js/lib/signals.ts` | `assetSignals()`, a pure function |
| `resources/js/config/nav.ts` | Group ids, the Stammdaten split, `navEntryFor()` |
| `resources/js/components/app-sidebar.tsx` | Foldable groups, status dots |
| `resources/js/components/appearance-control.tsx` | Density groups |
| `resources/js/layouts/app-layout.tsx` | `pageHeader` flag |
| `resources/js/components/data-table/data-table.tsx` | `embedded` and `rowActions` |
| `resources/css/app-inertia.css` | Canvas colour, page-card class |
| `resources/views/app.blade.php` | Pre-paint of density attributes |
| `app/Support/SignalWindows.php` | The warning windows, from settings |
| `app/Http/Controllers/App/AssetController.php` | `signalWindows` prop on show |
| `app/Http/Middleware/HandleInertiaRequests.php` | `type` on `statusNav` |
| `resources/js/pages/assets/{index,show,create,edit,asset-form}.tsx` | The pilot |

---

### Task 0: Branch

- [ ] **Step 1: Branch off `main`.** Run `git switch -c feat/gui-overhaul`.
  `main` cuts releases automatically, so nothing of this plan lands on it
  directly. Wave 0 (Task 1) may go out as its own PR first.

---

### Task 1: Brix 1.7.0

**Files:**
- Modify: `package.json`, `pnpm-lock.yaml`
- Modify: whatever the bump breaks (expected: nothing)

**Interfaces:**
- Produces: Brix 1.7.0 APIs for every later task: `PageHeader.leading`,
  `SaveBar`, `RecordAvatar`, `NavGroup` (`open`, `onOpenChange`, `label`,
  `icon`), `DataTable.rowActions: (row: T) => RowMenuAction[]`, and
  `AppearancePicker.groups` including `'tableDensity' | 'pageDensity'`.

- [ ] **Step 1: Bump the pins**

  Set `@noix-dev/brix-core`, `@noix-dev/brix-react` and `@noix-dev/brix-tokens`
  to `1.7.0` in `package.json`. Then run `ddev exec pnpm install`.
  Expected: the lockfile resolves all three to 1.7.0.

- [ ] **Step 2: Run the full gate**

  ```bash
  ddev exec pnpm test
  ddev exec pnpm build
  ddev artisan test
  ```

  Expected: all three pass. If something fails, fix the cause in the calling
  code (no Brix changes), and re-run.

- [ ] **Step 3: Smoke-check in the browser**

  Log in at https://inventorix.ddev.site/app and open these pages:
  - the asset list
  - an asset
  - the asset edit page
  - the dashboard
  - the settings

  Expected: each looks as before, with no console errors.

- [ ] **Step 4: Commit**

  ```
  build(deps): update brix to 1.7.0
  ```

---

### Task 2: Page primitives — `PageCard`, `PageHead`, the canvas and the `AppLayout` flag

**Files:**
- Create: `resources/js/components/page/page-card.tsx`
- Create: `resources/js/components/page/page-head.tsx`
- Create: `resources/js/components/page/__tests__/page-head.test.tsx`
- Modify: `resources/js/config/nav.ts`
- Modify: `resources/js/layouts/app-layout.tsx`
- Modify: `resources/js/layouts/__tests__/app-layout.test.tsx`
- Modify: `resources/css/app-inertia.css`

**Interfaces:**
- Produces, in `components/page/page-card.tsx`:
  - `PageCard({ shape?: boolean; className?: string; children: ReactNode })`
  - It renders `<section data-slot="page-card">`.
  - With `shape`, it also carries `data-brix-page-shape=""`, so Brix page
    density reaches it.
- Produces, in `components/page/page-head.tsx`:
  - `IconTile({ icon: LucideIcon })`: a 44px square, the icon on
    `--accent-tint`, ink `--primary-on-wash`, radius `--radius`, `aria-hidden`.
  - `PageHead(props: PageHeadProps)`:

    ```ts
    interface PageHeadProps {
        title: string;
        /** Small monospace line above the title; a link when href is set. */
        eyebrow?: { label: string; href?: string };
        leading?: ReactNode;          // IconTile or RecordAvatar
        count?: number | null;        // drawn beside the title with formatNumber(); hidden when null/undefined
        badges?: ReactNode;
        actions?: ReactNode;
    }
    ```

    It wraps Brix `PageHeader` with `titleAs="h1"`, using `leading`, `badges`
    and `actions`. An eyebrow with an `href` renders as an Inertia `Link`.
- Produces, in `config/nav.ts`:
  - A new `id` field on `NavGroup`:
    `'overview' | 'inventory' | 'master_data' | 'administration' | 'operations' | 'reports' | 'settings' | 'tools'`.
  - `navEntryFor(path: string): { group: NavGroup; item: NavItem } | null`. It
    returns the first item whose `match(path)` is true.
- Produces, in `layouts/app-layout.tsx`:
  - A new prop `pageHeader?: boolean`, defaulting to `true`.
  - With `false`, AppLayout renders neither its `PageHeader` nor
    `ImportResult`. The scaffold draws both.

- [ ] **Step 1: Write the failing tests**

  In `page-head.test.tsx`:
  - `renders the title as the page's h1`
  - `renders an eyebrow with an href as a link`, asserting
    `getByRole('link', { name: 'Assets · INV-7' })` has
    `href="/app/assets"`
  - `formats the count and hides it when null`: `1284` renders as
    `"1,284"` in en, and `null` renders no count element
  - `navEntryFor finds the asset entry for a nested path`:
    `navEntryFor('/app/assets/a1/edit')?.item.href === '/app/assets'`, and its
    `group.id === 'inventory'`

  In `app-layout.test.tsx`:
  - `pageHeader={false} draws no page header`: no `h1` from AppLayout, and the
    children still render

- [ ] **Step 2: Run them to see them fail**

  Run: `ddev exec pnpm test resources/js/components/page resources/js/layouts`
  Expected: FAIL, because the modules and the prop are missing.

- [ ] **Step 3: Implement**

  Implement the primitives, `navEntryFor`, the group ids and the flag. In
  `app-inertia.css`, add:
  - the canvas: the frame's content region on `var(--muted)`, and in `.dark`
    on `var(--background)`;
  - the `[data-slot="page-card"]` look: `background: var(--card)`,
    `1px solid var(--border)`, `border-radius: calc(var(--radius) + 4px)`,
    `overflow: hidden`, a hairline shadow.

  Find the frame's content slot name in Brix `FrameSidebar` 1.7. Do not add a
  wrapper div of your own.

- [ ] **Step 4: Run the tests to see them pass**

  Run: `ddev exec pnpm test resources/js/components/page resources/js/layouts`
  Expected: PASS.

- [ ] **Step 5: Commit**

  ```
  feat(ui): add page card, page head and the canvas
  ```

---

### Task 3: `ListPage` and the embedded data table

**Files:**
- Create: `resources/js/components/page/list-page.tsx`
- Create: `resources/js/components/page/__tests__/list-page.test.tsx`
- Modify: `resources/js/components/data-table/data-table.tsx`
- Modify: `resources/js/components/data-table/__tests__/data-table.test.tsx`

**Interfaces:**
- Consumes:
  - `PageCard`, `PageHead`, `IconTile` and `navEntryFor` from Task 2
  - `AppLayout` with `pageHeader={false}`, from Task 2
- Produces:

  ```ts
  interface ListPageProps {
      title: string;
      breadcrumbs: BreadcrumbItem[];
      count?: number | null;     // pass pagination.total
      actions?: ReactNode;
      children: ReactNode;       // the <DataTable embedded … />
  }
  ```

  - `ListPage` looks up `navEntryFor(usePage().url path)` for the leading
    `IconTile` (the item's icon) and the eyebrow (the group's label, no href).
  - It renders inside one `PageCard`: the head, then `props.importResult`
    through `ImportResult` as the notices, then `children`.
- Produces, on `DataTable`:
  - `embedded?: boolean`. With it, the table drops its own outer card (border,
    radius, `bg-card`), because the `PageCard` is the card. The bulk bar renders
    inside, above the table, not outside.
  - `rowActions?: (row: T) => RowMenuAction[]`, passed through to Brix
    `rowActions`. The existing `actions` prop stays for the pages not migrated
    yet.
  - With `embedded`, the footer `AppPagination` also gets `pageButtons`
    (numbered pages), as the spec asks. Non-embedded tables keep today's
    pager.

- [ ] **Step 1: Write the failing tests**

  In `list-page.test.tsx`, with `usePage` mocked to `url: '/app/assets'`:
  - `draws the nav icon tile, the group as eyebrow and the count`: the eyebrow
    text is `'Inventory'` and the count is `'312'`
  - `renders the import result inside the card`

  In `data-table.test.tsx`:
  - `embedded drops the outer card`: the table root has no `rounded-lg border`
    wrapper
  - `rowActions draws a row menu`: the kebab is present and opens a menu with
    the given labels

- [ ] **Step 2: Run them to see them fail**

  Run: `ddev exec pnpm test resources/js/components/page/__tests__/list-page.test.tsx resources/js/components/data-table`
  Expected: FAIL.

- [ ] **Step 3: Implement `ListPage`, `embedded` and `rowActions`**

- [ ] **Step 4: Run them to see them pass**

  Run the same command. Expected: PASS.

- [ ] **Step 5: Commit**

  ```
  feat(ui): add the list page scaffold
  ```

---

### Task 4: `DetailPage`, `StatusBand`, `SignalRow`, `useDetailTab` and `assetSignals`

**Files:**
- Create: `resources/js/components/page/detail-page.tsx`
- Create: `resources/js/hooks/use-detail-tab.ts`
- Create: `resources/js/lib/signals.ts`
- Create: `resources/js/components/page/__tests__/detail-page.test.tsx`
- Create: `resources/js/lib/__tests__/signals.test.ts`
- Modify: `resources/js/lang/de.json`, `en.json` (keys `signals.*`, `detail.activity`)

**Interfaces:**
- Consumes: `PageCard` and `PageHead` from Task 2.
- Produces, in `lib/signals.ts`:

  ```ts
  export interface SignalWindows { audit: number; checkin: number; warranty: number } // days
  export interface Signal { key: 'audit' | 'checkin' | 'warranty'; tone: 'danger' | 'warning'; text: string }
  export function assetSignals(
      dates: { nextAuditDate: string | null; expectedCheckin: string | null; warrantyEnd: string | null }, // ISO yyyy-mm-dd
      windows: SignalWindows,
      today: string, // ISO yyyy-mm-dd
  ): Signal[]
  ```

  Rules, applied per date:
  - before `today`: `danger` (overdue, or for warranty, ended);
  - from `today` up to and including `today + window` days: `warning`;
  - later, or `null`: nothing.

  The order is audit, checkin, warranty. Texts use `t()` with the formatted
  date and the day count.
- Produces, in `components/page/detail-page.tsx`:
  - `StatusBand({ children: ReactNode; actions?: ReactNode })`: an uppercase
    "Status" label, the state text, and the actions on the right.
  - `SignalRow({ signals: Signal[] })`: returns `null` for an empty list.
  - `DetailPage(props)`:

    ```ts
    interface DetailTab { value: string; label: string; count?: number; panel: ReactNode }
    interface DetailPageProps {
        title: string;
        breadcrumbs: BreadcrumbItem[];
        eyebrow: { label: string; href: string };
        leading?: ReactNode;
        badges?: ReactNode;
        actions?: ReactNode;
        band?: ReactNode;            // a <StatusBand>, or omitted
        signals?: Signal[];
        tabs: DetailTab[];           // main bar, underline; tabs[0] is the overview
        activity?: DetailTab[];      // lower bar, pill, below border-t-8 --muted
        listLabel: string;           // accessible name of the main tab list
    }
    ```

    - It renders one `PageCard shape`. Inside come the head, the band, the
      signal row, the main `Tabs` (`variant="underline"`), and, when
      `activity` is given, the separator and the pill `Tabs` with
      `listLabel={t('detail.activity')}`.
    - A tab's `count` is passed to Brix only when it is `> 0`.
- Produces, in `hooks/use-detail-tab.ts`:
  - `useDetailTab(values: string[], param = 'tab'): [string, (value: string) => void]`
  - It reads `?tab=` from `window.location.search`. It falls back to
    `values[0]` when the parameter is missing or unknown.
  - Setting a value writes `?tab=` with Inertia's client-side
    `router.replace({ url, preserveState: true, preserveScroll: true })`
    (`@inertiajs/core` 3.11). It keeps the other params, and setting
    `values[0]` removes the param.
  - Never use raw `history.replaceState`: Inertia keeps its page object in
    `history.state`, and Back/Forward would break.

- [ ] **Step 1: Write the failing tests**

  In `signals.test.ts`, with `today = '2026-12-23'` and
  `windows = { audit: 14, checkin: 7, warranty: 90 }`:
  - `nextAuditDate '2026-12-22'` gives an `audit` signal with tone `danger`
  - `'2027-01-06'` (exactly 14 days ahead) gives `audit` with `warning`
  - `'2027-01-07'` gives no audit signal
  - `expectedCheckin '2026-12-23'` (today) gives `checkin` with `warning`
  - `warrantyEnd '2027-03-23'` (90 days ahead) gives `warranty` with `warning`
  - a warranty window of `0` with `'2026-12-24'` gives nothing; with
    `'2026-12-22'` it gives `danger`
  - all three set give the order `['audit', 'checkin', 'warranty']`

  In `detail-page.test.tsx`:
  - `opens the first tab without ?tab and the named one with it`
  - `falls back to the first tab for an unknown ?tab` (Review Focus 2)
  - `switching a tab goes through router.replace and keeps other params`: with
    the URL `?tab=licenses&x=1` and a switch to the first tab, the mocked
    `router.replace` gets `url` ending in `?x=1` with
    `preserveState: true` (Review Focus 5)
  - `hides a zero count on a tab`
  - `renders no signal row for no signals`
  - `renders the activity bar as a second tab list`: two `tablist`s, the second
    named 'Activity'

- [ ] **Step 2: Run them to see them fail**

  Run: `ddev exec pnpm test resources/js/lib/__tests__/signals.test.ts resources/js/components/page/__tests__/detail-page.test.tsx`
  Expected: FAIL.

- [ ] **Step 3: Implement**

  Implement `assetSignals`, `useDetailTab`, `StatusBand`, `SignalRow` and
  `DetailPage`, and add the i18n keys in both languages.

- [ ] **Step 4: Run them to see them pass**

  Run the same command. Expected: PASS.

- [ ] **Step 5: Commit**

  ```
  feat(ui): add the detail page scaffold, signals and the tab in the url
  ```

---

### Task 5: `signalWindows` on the asset detail

**Files:**
- Create: `app/Support/SignalWindows.php`
- Modify: `app/Http/Controllers/App/AssetController.php` (`show`)
- Test: `tests/Feature/App/AssetControllerTest.php`

**Interfaces:**
- Produces:
  - `App\Support\SignalWindows::current(): array{audit: int, checkin: int, warranty: int}`
  - `audit` is `AlertSettings::audit_warning_days`.
  - `checkin` is `AlertSettings::checkin_warning_days`.
  - `warranty` is the largest value in `WarrantySettings::lead_days`, or `0`
    when the list is empty.
- Produces: the `assets/show` prop `signalWindows`, in exactly that shape. Task 6
  passes it to `assetSignals`.

- [ ] **Step 1: Write the failing tests**

  - `test_show_returns_signal_windows`: set `audit_warning_days = 14`,
    `checkin_warning_days = 7` and `lead_days = [30, 90, 60]`. Assert
    `signalWindows.audit === 14`, `.checkin === 7` and `.warranty === 90`.
  - `test_show_signal_windows_warranty_is_zero_without_lead_days`: set
    `lead_days = []` and assert `signalWindows.warranty === 0` (Review
    Focus 3).

- [ ] **Step 2: Run them to see them fail**

  Run: `ddev artisan test --filter=signal_window`
  Expected: FAIL.

- [ ] **Step 3: Implement**

  Implement `SignalWindows::current()` and add
  `'signalWindows' => SignalWindows::current()` to the props in `show`.

- [ ] **Step 4: Run them to see them pass, then run pint**

  ```bash
  ddev artisan test --filter=signal_window
  ddev exec vendor/bin/pint --test
  ```

  Expected: PASS, and pint is clean.

- [ ] **Step 5: Commit**

  ```
  feat(assets): send the signal windows to the asset detail
  ```

---

### Task 6: Asset list and asset detail on the scaffolds

**Files:**
- Modify: `resources/js/pages/assets/index.tsx`
- Modify: `resources/js/pages/assets/show.tsx`
- Modify: `resources/js/pages/assets/__tests__/show.test.tsx`
- Modify: `resources/js/pages/assets/__tests__/permissions.test.tsx`
- Modify: `resources/js/pages/__tests__/items-index-actions.test.tsx` and
  `index-permissions.test.tsx` (the assets cases only)
- Modify: `resources/js/lang/de.json`, `en.json`

**Interfaces:**
- Consumes:
  - `ListPage` and `DataTable embedded rowActions` from Task 3
  - `DetailPage`, `StatusBand`, `SignalRow`, `assetSignals` and
    `SignalWindows` from Task 4
  - the `signalWindows` prop from Task 5

**List** (`index.tsx`):
- Use `<ListPage title={t('nav.item.assets')} count={assets.meta.total} …>`.
- **Head actions**, in this order:
  1. Export
  2. Import
  3. one Brix `MenuRoot` labelled `t('assets.bulk_actions')` with bulk
     checkout, bulk checkin and bulk edit, each still gated by its `can()`.
     The menu is not rendered at all when none of the three is allowed.
  4. the filled `＋ t('assets.new')` (keep the existing key), last
- **Row menu**, replacing the icon cell:
  - QR label print
  - Edit, as an `href` and only with `assets.edit`
  - Delete, as `danger` and only with `assets.delete`, through the existing
    `remove()` confirm
  - There is no "View" entry: a click on the row opens the asset.
- **Columns:**
  - `asset_tag` comes first.
  - Then `name`: the name in bold, or the model name when there is none. Under
    it, in muted text, the manufacturer and serial.
  - The other columns stay, hideable as today.

**Detail** (`show.tsx`):
- **Title:** `asset.name ?? asset.model_name ?? asset.asset_tag ?? t('common.asset')`
  (Review Focus 1).
- **Leading:** `RecordAvatar` with `src={asset.image_url}`. The initials are
  the first letters of the first two words of the title.
- **Eyebrow:** `{ label: \`${t('nav.item.assets')} · ${asset.asset_tag}\`, href: '/app/assets' }`.
  Without an asset tag, the label is just the list name.
- **Badges:** `StatusBadge`, archived, and acceptance when it is pending or
  declined.
- **Actions:** "QR drucken" first, then Edit (`can('assets.edit')`), last
  and filled as the main action.
  - "QR drucken" opens the existing `QrPrintModal` with the `qrItem` the page
    builds today.
  - `AssetQrCard` and the side column (`DetailLayout`) go away.
- **Band:**
  - The state text:
    - checked out: "Ausgegeben an {assignee link} seit {last_checkout}",
      plus " · Rückgabe erwartet {expected_checkin}" when set;
    - otherwise: the location.
  - The actions: `AuditDialog`, then `CheckoutDialogs`, with today's
    conditions and `checkoutBlocker` untouched.
- **Signals:** `assetSignals({ nextAuditDate, expectedCheckin, warrantyEnd }, signalWindows, today)`.
  `today` is the local date as an ISO string.
- **Main tabs:**
  1. Overview
  2. Accessories
  3. Licenses
  4. Components
  5. Attachments

  Each is shown only when its prop is non-null, as today.
- **Activity tabs:** History, then Maintenances (`can('maintenances.view')`),
  then Acceptances.
  - Acceptances are built from the `history` entries with
    `event === 'accepted' | 'declined'`. They are drawn with the existing
    `AssetHistory` component on that subset, and need no new prop.
  - The tab is shown only when the subset is non-empty.
- **Overview:** one `DescriptionList` grid in four groups. Every field from
  today's three cards goes into exactly one group:
  - **General:** serial, category, manufacturer, model, tags, requestable,
    physical, BYOD, created, updated.
  - **Location & assignment:** assigned to, location, default location,
    last checkout, last checkin, expected checkin, acceptance, checkouts,
    checkins, requests, last audit, next audit.
  - **Purchase:** supplier, order number, purchase date, purchase cost,
    warranty, depreciate, EOL date.
  - **Custom fields:** as today.

  The notes, when set, sit full width under the grid.

- [ ] **Step 1: Rewrite the failing tests**

  In `show.test.tsx`, replace the `detail-layout` assertions:
  - `shows the title, status and archived badges in the head`
  - `falls back to the model name, then the asset tag, for the title`
    (Review Focus 1)
  - `shows the checked-out state with the assignee link in the status band`
  - `keeps the checkout action disabled with its reason when blocked`
  - `shows an overdue audit signal`, with
    `next_audit_date` before today and
    `signalWindows = { audit: 14, checkin: 7, warranty: 90 }`
  - `puts History, Maintenances and Acceptances in the activity tab list`:
    Acceptances lists only the `accepted` and `declined` history entries, and
    is absent when there are none
  - `opens the QR print dialog from the head action`

  First update the `@/layouts/app-layout` mock in `show.test.tsx` so it draws no
  `<h1>` when `pageHeader={false}`. Otherwise two level-1 headings break every
  heading query.

  In `items-index-actions.test.tsx` and `index-permissions.test.tsx`, update
  the assets cases:
  - the row menu has Edit and Delete under the matching permission, and there
    are no icon buttons;
  - without any bulk permission there is no 'Bulk actions' menu.

- [ ] **Step 2: Run them to see them fail**

  Run: `ddev exec pnpm test resources/js/pages/assets resources/js/pages/__tests__`
  Expected: FAIL.

- [ ] **Step 3: Migrate `index.tsx` and `show.tsx`, and add the i18n keys**

- [ ] **Step 4: Run the page tests and the full suite**

  ```bash
  ddev exec pnpm test
  ddev exec pnpm build
  ```

  Expected: PASS.

- [ ] **Step 5: Check in the browser**

  Look at the asset list and an asset that is checked out, in light and dark
  mode, beside `mockup.html` (Liste and Detail). Expected: the same bands in
  the same order.

- [ ] **Step 6: Commit**

  ```
  feat(assets): move the asset list and detail to the page language
  ```

---

### Task 7: `FormPage`, `FormSection` and `saveBarState`

**Files:**
- Create: `resources/js/components/page/form-page.tsx`
- Create: `resources/js/components/page/__tests__/form-page.test.tsx`

**Interfaces:**
- Consumes: `PageCard`, `PageHead` and `IconTile` from Task 2.
- Produces:

  ```ts
  export function saveBarState(f: { processing: boolean; isDirty: boolean; hasErrors: boolean }): SaveBarState
  // processing → 'saving'; else hasErrors → 'error'; else isDirty → 'dirty'; else 'clean'
  interface FormPageProps {
      title: string;                          // "Asset bearbeiten"
      breadcrumbs: BreadcrumbItem[];
      eyebrow: { label: string; href: string };
      onSubmit: (e: FormEvent) => void;
      state: SaveBarState;                    // from saveBarState()
      error?: string;                         // shown by SaveBar on 'error'
      cancelHref: string;                     // where Abbrechen goes (the record or the list)
      onDiscard: () => void;                  // form.reset()
      children: ReactNode;                    // <FormSection>s
  }
  export function FormSection(props: { title: string; description?: string; children: ReactNode }): JSX.Element
  ```

  - `FormPage` renders one `PageCard shape` holding the head (with the nav
    `IconTile`), a `<form onSubmit>` with the sections, and a sticky `SaveBar`
    (`persistent`, `single`). `secondary` holds an "Abbrechen" `Link` to
    `cancelHref`.
  - `FormSection`: from 1024px up, the heading and hint sit in a 220px column
    and the fields in a two-column grid. Below that, everything stacks.
    Children may use `md:col-span-2` for wide controls.

- [ ] **Step 1: Write the failing tests**

  - `saveBarState` maps the four cases above, and `processing` wins over
    `hasErrors`.
  - `renders one Save and no save-and-close`: exactly one submit button, named
    'Save'.
  - `Cancel links to cancelHref`.
  - `Discard calls onDiscard` (Review Focus 5).
  - `FormSection renders its title as a heading with the description`.

- [ ] **Step 2: Run them to see them fail**

  Run: `ddev exec pnpm test resources/js/components/page/__tests__/form-page.test.tsx`
  Expected: FAIL.

- [ ] **Step 3: Implement**

- [ ] **Step 4: Run them to see them pass**

  Run the same command. Expected: PASS.

- [ ] **Step 5: Commit**

  ```
  feat(ui): add the form page scaffold with the save bar
  ```

---

### Task 8: Asset create and edit on `FormPage`

**Files:**
- Modify: `resources/js/pages/assets/asset-form.tsx`
- Modify: `resources/js/pages/assets/create.tsx`
- Modify: `resources/js/pages/assets/edit.tsx`
- Modify: `resources/js/pages/assets/__tests__/asset-form.test.tsx`

**Interfaces:**
- Consumes: `FormPage`, `FormSection` and `saveBarState` from Task 7.

**What changes:**
- `AssetForm` keeps its props, `useForm` and `submit` logic unchanged.
- It now renders `FormPage`. `AssetForm` takes over the page chrome, so
  `create.tsx` and `edit.tsx` only pass `title`, `breadcrumbs`, `eyebrow` and
  `cancelHref`. Each of today's `FormCard`s becomes a `FormSection` with the
  same title and description.
- The form's own submit button goes away; the `SaveBar` submits.
- **Eyebrow:**
  - edit: `Assets · {asset_tag}` → `/app/assets/{id}`
  - create: `Assets` → `/app/assets`
- **`cancelHref`:**
  - edit: `/app/assets/{id}`
  - create: `/app/assets`
- **State:**
  `saveBarState({ processing: form.processing, isDirty: form.isDirty, hasErrors: Object.keys(form.errors).length > 0 })`.

- [ ] **Step 1: Update the failing tests**

  - `submits through the save bar`: pressing 'Save' calls the mocked `post` or
    `put` with the same URL as today.
  - `renders the sections General, Assignment, Purchase, Lifecycle and Notes as headings`.
  - `edit cancels to the asset, create to the list`.

- [ ] **Step 2: Run them to see them fail**

  Run: `ddev exec pnpm test resources/js/pages/assets/__tests__/asset-form.test.tsx`
  Expected: FAIL.

- [ ] **Step 3: Migrate**

- [ ] **Step 4: Run the full suite and the build**

  ```bash
  ddev exec pnpm test
  ddev exec pnpm build
  ddev artisan test --filter=AssetControllerTest
  ```

  Expected: PASS, and the redirects are unchanged.

- [ ] **Step 5: Commit**

  ```
  feat(assets): move asset create and edit to the form page
  ```

---

### Task 9: Sidebar — foldable groups, the Stammdaten split, status dots

**Files:**
- Modify: `resources/js/config/nav.ts`
- Modify: `resources/js/components/app-sidebar.tsx`
- Modify: `resources/js/components/__tests__/app-sidebar.test.tsx`
- Modify: `app/Http/Middleware/HandleInertiaRequests.php`
- Test: `tests/Feature/App/StatusNavTest.php` (create; or extend the existing
  `statusNav` test if one exists — grep first)
- Modify: `resources/js/types/index.ts` (`statusNav` entry type)
- Modify: `resources/js/lang/de.json` (`"nav.group.master_data": "Stammdaten"`)
  and `en.json` (`"Master data"`)

**Interfaces:**
- Consumes: the `NavGroup.id` from Task 2.
- **Stammdaten split:** a new group `{ id: 'master_data' }` right after
  `inventory`, holding manufacturers, suppliers, locations, categories, asset
  models and depreciations, in that order. They move out of `inventory`.
- **`statusNav` entries:**
  `{ id: string; name: string; count: number; type: 'deployable' | 'pending' | 'undeployable' | 'archived' }`.
  The type comes from `StatusLabel::type`.
- **Sidebar:**
  - Each group is a Brix `NavGroup` (`label`, `open`, `onOpenChange`).
  - The open state is kept in `localStorage['inventorix.nav.closedGroups']` as
    a JSON array of group ids. Unreadable storage counts as an empty array.
  - On every render where the current path's group is in that array, the group
    is drawn open. The stored array is not changed until the user presses its
    trigger. Folding stays possible.
  - **Deviation from the spec, on purpose:** the spec wanted a folded group
    that holds the current page to show its head as active. Brix 1.7
    `NavGroup` has no prop for that. So the group opens instead, and the
    current row is visible. Note it in the wave report as a candidate Brix
    issue. Do not fork `NavGroup`.
  - The status dot colour by type: `deployable` → `--success`, `pending` →
    `--warning`, `undeployable` → `--destructive`, `archived` →
    `--muted-foreground`. A status that has assets checked out still shows its
    type's colour.

- [ ] **Step 1: Write the failing tests**

  `app-sidebar.test.tsx`:
  - `moves Manufacturers into the Master data group`
  - `folds a group and remembers it`: press the 'Administration' trigger, then
    `localStorage` holds `["administration"]` and the Users link is gone
  - `opens the folded group that holds the current page`, with
    `localStorage = ["inventory"]` and `url = '/app/assets'`: the Assets link is
    visible (Review Focus 4)
  - `keeps a folded group without the current page folded`
  - `draws a status dot per type`: the dot for a `pending` entry carries the
    warning class

  PHP: `test_status_nav_carries_the_status_type`, asserting
  `statusNav.0.type === 'deployable'` for a deployable label with
  `show_in_nav`.

- [ ] **Step 2: Run them to see them fail**

  ```bash
  ddev exec pnpm test resources/js/components/__tests__/app-sidebar.test.tsx
  ddev artisan test --filter=status_nav
  ```

  Expected: FAIL.

- [ ] **Step 3: Implement**

- [ ] **Step 4: Run the full gate**

  ```bash
  ddev exec pnpm test
  ddev artisan test
  ddev exec vendor/bin/pint --test
  ```

  Expected: PASS.

- [ ] **Step 5: Commit**

  ```
  feat(nav): fold sidebar groups and split off master data
  ```

---

### Task 10: Density in the appearance control

**Files:**
- Modify: `resources/js/components/appearance-control.tsx`
- Modify: `resources/js/components/__tests__/appearance-control.test.tsx`
- Modify: `resources/views/app.blade.php` (the pre-paint script)

**What changes:**
- `AppearancePicker` takes `groups={['mode', 'tableDensity', 'pageDensity']}`.
  The table and page densities stay uncontrolled, so the picker stores them
  under `storagePrefix="inventorix"` and applies them itself.
- The pre-paint script in `app.blade.php` also sets
  `data-brix-table-density` and `data-brix-page-density` on `<html>`. It reads
  them from the same storage keys the picker writes, and sets no attribute for
  `normal`.
- Take the key names from `appearanceBootScript` in `@noix-dev/brix-core`
  1.7.0. Do not invent them.

- [ ] **Step 1: Write the failing tests**

  - `offers table and page density beside the colour mode`: the picker shows a
    group for each.
  - `choosing compact table density sets the root attribute`:
    `document.documentElement` has `data-brix-table-density="compact"`.

- [ ] **Step 2: Run them to see them fail**

  Run: `ddev exec pnpm test resources/js/components/__tests__/appearance-control.test.tsx`
  Expected: FAIL.

- [ ] **Step 3: Implement**

- [ ] **Step 4: Run them to see them pass, then check a reload**

  Pick "Kompakt" and reload the page. Expected: the table is compact from the
  first paint, without a jump.

- [ ] **Step 5: Commit**

  ```
  feat(ui): offer table and page density
  ```

---

### Task 11: Wave check

- [ ] **Step 1: Full gate**

  ```bash
  ddev exec pnpm test
  ddev exec pnpm build
  ddev artisan test
  ddev exec vendor/bin/pint --test
  ```

  Expected: all pass.

- [ ] **Step 2: Name check**

  Run:

  Grep every file changed against `main`, and every commit message, for the
  names of the reference product. The pattern is kept outside this repository
  so the names never land here.

  Expected: no match (lockfile integrity hashes can match by chance; ignore
  those).

- [ ] **Step 3: Unmigrated pages still work**

  Open these pages, which still use the old `AppLayout` header:
  - licenses list
  - users list
  - settings
  - dashboard

  Expected: they look as before, apart from the new canvas and sidebar.

- [ ] **Step 4: Report**

  List the pages now on the scaffolds (the four asset pages) and anything that
  had to deviate from the spec, with the reason.
