# GUI overhaul, wave 5 (the rest) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the last pages onto the one-card page language, then remove
the old `AppLayout` head path. The pages are:
- the dashboard;
- settings;
- my items, and answering an acceptance in the app;
- the guest acceptance response;
- the QR generator;
- the forbidden page;
- sign-in and set-password, which are checked only.

**Architecture:**
- Waves 1–4 built `ListPage`, `DetailPage`, `FormPage`, `FormSection`,
  `PlainPage`, `PageCard` and `PageHead`, and moved every list, detail and
  form page onto them.
- This wave builds no new scaffold.
  - Settings, my items, the in-app acceptance, the QR generator and the
    forbidden page become `PlainPage`s.
  - The dashboard stays a grid, as the spec asks. It draws a head card
    (`PageCard` + `PageHead`) inside `AppLayout`, then the tiles and the
    blocks.
  - The guest acceptance page has no app shell. It gets a centred
    `PageCard` with a `PageHead`.
- The dashboard gains one read-only prop, `assetsByStatus`, for the new
  "assets by status" block. The spec allows this addition.
- **Last task:** with no page left on the old path, `AppLayout` loses its
  own head (`PageHeader`, `description`, `badges`, `actions`, `pageHeader`
  and the import result). The unused `components/form/form-card.tsx` is
  deleted.

**Tech Stack:**
- Frontend: Laravel 13, Inertia v2, React 19 and TypeScript, with
  `@noix-dev/brix-react`, `-core` and `-tokens` 1.8.0.
- Frontend tests: vitest with Testing Library and happy-dom.
- Backend tests: feature tests run with `php artisan test`.

**Spec:** `docs/specs/2026-12-23-gui-overhaul-design.md`. The relevant
sections are "Dashboard", "Settings, auth and other pages", "Building
blocks", "Rollout waves" item 5 and the paragraph after it, and "Decisions
taken by the builder". The dashboard mockup is the `v-dash` view in
`docs/specs/2026-12-23-gui-overhaul/mockup.html`.

**Reference pages:**
- For a `PlainPage` and its test, read `pages/reports/index.tsx` and
  `pages/reports/__tests__/index.test.tsx`.
- For titled blocks inside a page card (no card in a card), read
  `components/page/fact-group.tsx` and the Permissions tab of
  `pages/users/show.tsx`.
- For the underline tabs inside a page card, read
  `components/page/detail-page.tsx`.

**Scope:** wave 5 of the spec, the last wave.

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
- Code, comments, docs and commit messages name no other product. This is a
  public repository.
- **The only backend change is the dashboard's `assetsByStatus` prop**
  (Task 1).
  - No other new prop and no route change.
  - Every `store`, `update` and `destroy` keeps redirecting where it does
    today.
- **One card per page.** A page's content sits in its `PageCard`. Inside it
  there is no Brix `Card`; blocks inside it are titled sections, as in
  `fact-group.tsx`. The dashboard is the one exception: it stays a grid of
  cards (spec "Dashboard").
- **The head.**
  - Every page draws `PageHead` with an `h1`.
  - The icon tile and the eyebrow come from the nav entry, where the page has
    one.
  - A page outside the nav (forbidden, the guest acceptance) has no eyebrow.
- **"Content stays as it is"** for settings, my items, the acceptance pages,
  the QR generator and forbidden (spec "Settings, auth and other pages").
  - Same fields, tables, texts, links, posts and empty states.
  - Only the frame changes: head, card and section titles.
- **Sign-in and set-password do not change** (spec: "There is no other
  change"). They already use Brix's split frame.
- Tests are updated with the page they test, never dropped or weakened.
  - A test moves to the new shape.
  - A test changes only where the spec changes the behaviour (the head, the
    headings, the card). The task says so wherever that happens.
- Use Conventional Commits, ending with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Commit only when the user has asked for commits in this run. Otherwise stage
  nothing and report.

## Review Focus

1. **A dashboard user who lacks some permissions.**
   - Without `assets.view` there are no asset tiles and no "assets by status"
     block; the server sends neither.
   - "Audit starten" shows only with both `assets.view` and `assets.audit`.
   - "Asset ausgeben" shows only with `handovers.create`.
   - With no widget at all, the head still draws, and the empty state sits
     under it.
   - Tests: Tasks 1 and 2.
2. **A status with no assets, or no assets at all.**
   - `assetsByStatus` lists only status labels that hold at least one asset.
     Soft-deleted assets are not counted.
   - An empty list draws the block with `dashboard.no_assets_by_status`, not
     an empty bar list.
   - Tests: Tasks 1 and 2.
3. **A due tile with a count of 0.** It has no coloured edge. The edge is
   drawn only where the count is above 0: warning for "due soon", danger for
   "overdue". Tests: Task 2.
4. **Settings: one tab's Save.** Each tab keeps its own form and its own Save
   button. `PlainPage` renders no `<form>` around the tabs. Saving the
   General tab puts to `/app/settings/general` and nothing else. Tests:
   Task 3.
5. **The guest acceptance page.** The visitor is not signed in.
   - The page has no sidebar, no topbar and no nav eyebrow.
   - There is exactly one `h1`.
   - Once answered, the buttons are gone, as today.
   - Tests: Task 4.

---

## File Structure

| File | Responsibility |
|---|---|
| `app/Http/Controllers/App/DashboardController.php` | Adds `assetsByStatus` |
| `tests/Feature/App/DashboardControllerTest.php` | Pins `assetsByStatus` |
| `components/assets/status-badge.tsx` | Exports `statusTypeTone` |
| `pages/dashboard.tsx` | Head card, tiles with the due edge, blocks, new status block |
| `pages/settings/index.tsx` | `PlainPage` with underline tabs |
| `pages/qr-generator/index.tsx` | `PlainPage` |
| `pages/errors/forbidden.tsx` | `PlainPage` |
| `pages/my-items/index.tsx` | `PlainPage` with titled sections |
| `pages/my-items/acceptance.tsx` | `PlainPage` with the my-items eyebrow |
| `pages/acceptance/respond.tsx` | Guest page: centred `PageCard` with `PageHead` |
| `components/acceptance/acceptance-form.tsx` | Drops its Brix card parts; sits inside a page card |
| `layouts/app-layout.tsx` | Loses its own head |
| `components/page/{list,detail,form,plain}-page.tsx` | Drop `pageHeader={false}` |
| `components/form/form-card.tsx`, `components/form/__tests__/form-card.test.tsx` | Deleted |
| `lang/{en,de}/dashboard.php` | New dashboard keys |

All frontend paths are under `resources/js/` unless they start with `app/`,
`tests/`, `lang/` or `docs/`.

---

### Task 0: Branch

- [ ] **Step 1:** From an up-to-date `main`, create `feat/gui-overhaul-wave-5`.
  Leave `.ddev/.env.local` unstaged; it is never committed.
- [ ] **Step 2:** Commit this plan:
  `docs: add the gui overhaul plan for wave 5`.

---

### Task 1: The `assetsByStatus` prop

**Files:**
- Modify: `app/Http/Controllers/App/DashboardController.php`
- Test: `tests/Feature/App/DashboardControllerTest.php`

**Interfaces:**
- Produces the Inertia prop `assetsByStatus`, sent only with `assets.view`,
  inside `assetWidgets()`:
  `array<int, array{id: string, name: string, type: string, count: int}>`.
  - `type` is `StatusLabel::type->value`: `deployable`, `pending`,
    `undeployable` or `archived`.
  - Only labels with at least one asset are included.
  - Ordered by `count` descending, then by `name`.
  - Soft-deleted assets are not counted.

- [ ] **Step 1: Write the failing tests** in `DashboardControllerTest`:
  - `test_assets_by_status_counts_per_label`:
    - Create label A (deployable) with 3 assets and label B (pending) with
      1 asset. Create label C with no asset. Create one more asset on A and
      soft-delete it.
    - Assert `assetsByStatus` has 2 rows.
    - Row 0 is A, with `type` `deployable` and `count` 3.
    - Row 1 is B, with `type` `pending` and `count` 1.
  - `test_assets_by_status_needs_assets_view`: a user with only
    `maintenances.view` gets no `assetsByStatus` prop. Follow the file's
    existing permission tests for how such a user is made.
- [ ] **Step 2: Run them to see them fail**
  Run: `ddev artisan test --filter=DashboardControllerTest`
  Expected: FAIL (missing prop).
- [ ] **Step 3: Implement it** in `assetWidgets()`. Count with
  `StatusLabel::withCount('assets')`; `assets()` is the existing `HasMany`,
  and the soft-delete scope applies to it. Drop labels whose count is 0.
- [ ] **Step 4: Run the tests**
  Run: `ddev artisan test --filter=DashboardControllerTest`, then
  `ddev exec vendor/bin/pint --test`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(dashboard): send the asset count per status`

---

### Task 2: The dashboard

The spec's "Dashboard" section and the mockup's `v-dash` view:
- **Head:** a head card with the icon tile and the eyebrow "Übersicht".
  Both come from the nav entry, whose group label is "Übersicht".
- **Actions:** the two most frequent actions.
- **Tiles:** a row of stat tiles. A tile gets a coloured edge only where
  something is due.
- **Blocks:** the blocks in cards, as today, plus the new "assets by status".

**Files:**
- Modify: `pages/dashboard.tsx`, `components/assets/status-badge.tsx`,
  `lang/{en,de}/dashboard.php`
- Test: `pages/__tests__/dashboard.test.tsx`

**Interfaces:**
- Consumes `assetsByStatus` from Task 1.
- Produces `export function statusTypeTone(type: string): StateTone` in
  `status-badge.tsx`, with today's `TYPE_TONE` mapping and `neutral` for an
  unknown type. `StatusBadge` uses it.
- New `Props` field:
  `assetsByStatus?: { id: string; name: string; type: string; count: number }[]`.
- New keys, en / de:
  - `dashboard.start_audit`: `Start audit` / `Audit starten`
  - `dashboard.issue_asset`: `Issue asset` / `Asset ausgeben`
  - `dashboard.assets_by_status`: `Assets by status` / `Assets nach Status`
  - `dashboard.no_assets_by_status`: `No assets yet.` / `Noch keine Assets.`

**Shape:**
- **Layout:** `AppLayout` with today's title and breadcrumbs and
  `pageHeader={false}` (Task 5 removes that prop), then:
  1. `PageCard` holding `PageHead`:
     - `title`: `t('dashboard.title')`;
     - `leading`: the nav entry's `IconTile`;
     - `eyebrow`: the nav group label;
     - `actions`: outline "Audit starten" linking to `/app/assets/audit`
       (needs `assets.view` and `assets.audit`), then primary "Asset
       ausgeben" linking to `/app/handovers/create` (needs
       `handovers.create`). Use `useCan`.
  2. Today's empty state, when `nothing`.
  3. One tile grid (`sm:grid-cols-2 lg:grid-cols-4`) with today's tiles in
     today's order: the asset count and the three warranty tiles, then the
     four due tiles. Labels, values, states and links are unchanged.
  4. The block grid (`lg:grid-cols-2`) with the four blocks.
- **The due edge.**
  - A due tile whose value is above 0 carries `data-due="overdue"` with
    `shadow-[inset_3px_0_0_var(--destructive)]`, or `data-due="due"` with
    `shadow-[inset_3px_0_0_var(--warning)]`.
  - A due tile with value 0 carries neither.
  - The asset and warranty tiles never carry an edge.
- **Blocks**, each a `Panel` (Brix `Card region`, `h2` title):
  1. Assets by status: Brix `MeterList` with
     `items={assetsByStatus.map(s => ({ id: s.id, label: s.name, value: s.count, tone: statusTypeTone(s.type) }))}`
     and `readout="both"`. When the list is empty, draw today's `Empty`
     with `dashboard.no_assets_by_status`. Draw the block only when the
     prop is present.
  2. Warranty expiring;
  3. Open maintenances;
  4. Latest documents.
  Blocks 2–4 keep today's tables, links and empty texts.

- [ ] **Step 1: Write the failing tests** in `dashboard.test.tsx`. The file's
  layout mock draws an `h1` of its own; change it to draw only its
  children, as the real layout does with `pageHeader={false}`. Mock
  `@/hooks/use-can` for the permissions.
  - `draws the head with the eyebrow and both actions`:
    - with all permissions, the `h1` reads `Dashboard` and the eyebrow reads
      `Overview`;
    - the link "Start audit" goes to `/app/assets/audit`;
    - the link "Issue asset" goes to `/app/handovers/create`.
  - `hides the actions the user may not use`:
    - with only `handovers.create`, "Issue asset" shows and "Start audit"
      does not;
    - with none, there is no head action.
  - `edges only the due tiles above zero`:
    - with `due={{ checkin_overdue: 4, checkin_due: 0, audit_overdue: 0, audit_due: 8 }}`,
      the check-ins overdue tile has `data-due="overdue"`;
    - the audits due tile has `data-due="due"`;
    - the two zero tiles and the asset tile have no `data-due`.
  - `draws the assets by status bars`: with two statuses, the region "Assets
    by status" holds both labels and both counts.
  - `says so when no asset has a status`: with `assetsByStatus={[]}` the
    region shows "No assets yet.".
  - `renders an empty state under the head when no widget is available`.
    This replaces today's empty-state test: the `h1` is still there.
  - The existing tests stay. "has one page heading, from the layout" now
    finds the one `h1` in the head card.
- [ ] **Step 2: Run them to see them fail**
  Run: `ddev exec pnpm test resources/js/pages/__tests__/dashboard.test.tsx`
  Expected: FAIL.
- [ ] **Step 3: Implement the page, `statusTypeTone` and the keys**, then
  run `ddev artisan lang:export`.
- [ ] **Step 4: Run the tests**
  Run: `ddev exec pnpm test resources/js/pages/__tests__/dashboard.test.tsx resources/js/components`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(dashboard): move the dashboard to the page language with assets by status`

---

### Task 3: Settings, QR generator and forbidden

**Files:**
- Modify: `pages/settings/index.tsx`, `pages/qr-generator/index.tsx`,
  `pages/errors/forbidden.tsx`
- Test: `pages/settings/__tests__/index.test.tsx`,
  `pages/qr-generator/__tests__/index.test.tsx`,
  `pages/errors/__tests__/forbidden.test.tsx`

**Shape:**
- **Settings:** `PlainPage` with today's title and breadcrumbs. `actions`
  keeps the outline Groups link.
  - The card holds today's `Tabs`, now `variant="underline"` as on the
    detail pages.
  - Each panel sits in `px-4 pb-4`.
  - The six tab components are unchanged: their own `<form>` and their own
    Save.
- **QR generator:** `PlainPage` with today's title and breadcrumbs.
  - The card body (`p-4`) starts with `qr_generator.description` as a muted
    paragraph.
  - Then come today's amount field and the two buttons, in a `max-w-md`
    block, with no Brix `Card`.
  - The print modal is unchanged.
- **Forbidden:** `PlainPage` with today's title and breadcrumbs. It has no
  nav entry, so it has no tile and no eyebrow. The card holds today's
  `EmptyState`, which stays `titleAs="h2"`.

- [ ] **Step 1: Write the failing tests**
  - Settings:
    - `has one heading, with the Groups link in the header`: move it to the
      `PageHead`; the link is inside `[data-slot="page-head-root"]`.
    - `draws the tabs inside the page card, without a form around them`:
      - the tablist is inside `[data-slot="page-card"]`;
      - no `<form>` contains the tablist;
      - the General panel has exactly one `<form>`.
    - `saves the general tab on its own`: submitting the General form puts to
      `/app/settings/general`, through the file's existing
      `@inertiajs/react` mock.
  - QR generator: `shows the description in the page card`. The existing
    download test stays.
  - Forbidden: the existing test moves to the `PlainPage`. There is one
    `h1`, the `EmptyState` `h2` sits inside the page card, and the back
    link goes to `/app`.
- [ ] **Step 2: Run them to see them fail**
  Run: `ddev exec pnpm test resources/js/pages/settings resources/js/pages/qr-generator resources/js/pages/errors`
  Expected: FAIL.
- [ ] **Step 3: Move the three pages.**
- [ ] **Step 4: Run the tests**
  Same command. Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(ui): move settings, the qr generator and forbidden to the page language`

---

### Task 4: My items and the acceptance pages

**Files:**
- Modify: `pages/my-items/index.tsx`, `pages/my-items/acceptance.tsx`,
  `pages/acceptance/respond.tsx`,
  `components/acceptance/acceptance-form.tsx`
- Test: `pages/my-items/__tests__/{index,acceptance}.test.tsx`,
  `pages/acceptance/__tests__/respond.test.tsx`, and the acceptance-form
  test if one exists

**Interfaces:**
- `AcceptanceForm` keeps its props (`acceptance`, `submitUrl`,
  `headingAs`).
  - It stops using Brix `CardHeader`, `CardTitle`, `CardDescription` and
    `CardContent`.
  - Its heading becomes a plain heading element of the same level, followed
    by the description paragraph, in `px-4 pt-4`.
  - Its body sits in `p-4`.
  - Texts, buttons, the signature pad and the post are unchanged.

**Shape:**
- **My items:** `PlainPage` with today's title and
  `breadcrumbs={[{ label: t('my_items.title') }]}`.
  - Each `Section` becomes a titled block: `h2` with `fact-group.tsx`'s
    heading classes, in `px-4 pb-4`.
  - The order, tables, names, badges, links and the empty state stay as
    today.
- **My acceptance:** `PlainPage` with:
  - `title`: `t('acceptance.confirm_receipt')`;
  - `breadcrumbs`: my items (href `/app/my-items`), then the title;
  - `eyebrow={{ label: t('nav.item.my_items'), href: '/app/my-items' }}`,
    which replaces today's back link and its key use;
  - in the card, `AcceptanceForm` with `headingAs="h2"`.
- **Guest response:**
  - No app shell, as today: a centred `max-w-2xl` `PageCard` on
    `bg-background`.
  - The card holds a `PageHead` with `title` `t('acceptance.confirm_receipt')`
    (the one `h1`) and `leading` an `IconTile` with lucide's `BadgeCheck`.
    It has no eyebrow.
  - Under the head comes `AcceptanceForm` with `headingAs="h2"`.
  - This changes the page's headings: the item name moves from `h1` to `h2`.
    The respond test changes for that reason.

- [ ] **Step 1: Write the failing tests**
  - My items:
    - `draws each section as a titled block in the page card`: with assets
      and licenses, the `h2` "Assets" and "Licenses" are inside
      `[data-slot="page-card"]`, and there is no `[data-slot="card"]`.
    - The existing five tests stay.
  - My acceptance:
    - `links back through the eyebrow`: the eyebrow link goes to
      `/app/my-items`.
    - `shows the item, the buttons and a link back` moves to that eyebrow
      link.
    - There is no `[data-slot="card"]`.
  - Respond:
    - `has one h1 and no app shell`: one `h1` reading "Confirm receipt", no
      `nav`, and the item name as an `h2`.
    - The three existing tests stay, changed only where they looked up the
      item name as `h1`.
- [ ] **Step 2: Run them to see them fail**
  Run: `ddev exec pnpm test resources/js/pages/my-items resources/js/pages/acceptance resources/js/components/acceptance`
  Expected: FAIL.
- [ ] **Step 3: Move the three pages and the form.** If
  `acceptance.back_to_my_items` has no other use afterwards, delete it from
  both languages and run `ddev artisan lang:export`.
- [ ] **Step 4: Run the tests**
  Same command. Expected: PASS.
- [ ] **Step 5: Commit**
  `feat(ui): move my items and the acceptance pages to the page language`

---

### Task 5: Remove the old head path

Spec: "Once wave 5 is in, no page renders the old `AppLayout` head path any
more, and the old path is removed."

**Files:**
- Modify: `layouts/app-layout.tsx`, `layouts/__tests__/app-layout.test.tsx`,
  `components/page/{list,detail,form,plain}-page.tsx`, `pages/dashboard.tsx`,
  `components/import/import-dialog.tsx` (its doc comment only)
- Delete: `components/form/form-card.tsx`,
  `components/form/__tests__/form-card.test.tsx`

**Interfaces:**
- `AppLayout` props become `{ title: string; breadcrumbs?: BreadcrumbItem[]; children: ReactNode }`.
  - It still renders `Head`, `FrameSidebar` with the topbar and the
    sidebar, the flash toasts, `<main className="space-y-6">` and
    `FeedbackHosts`.
  - It no longer imports `PageHeader` or `ImportResult`.
- `FeedbackHosts` stays exported, unchanged.

- [ ] **Step 1: Check that nothing still uses the path.**
  - Run:
    `grep -rn "pageHeader\|description=\|badges=\|actions=" resources/js --include=*.tsx | grep -i "<AppLayout"`
    Expected: only the four scaffolds' `pageHeader={false}`.
  - Run: `grep -rln "FormCard\|form-card" resources/js`
    Expected: only the two files to delete.
  - Run: `grep -rln "ImportDialog" resources/js/pages`
    Expected: every hit is a page that renders `ListPage`. `ListPage` draws
    the import result itself.
  - If any check fails, stop and report: a page is still on the old path.
- [ ] **Step 2: Rewrite the layout test**
  - Keep the flash toast tests and the "renders its children" check.
  - Replace "renders the title as the page heading and the actions" with
    `draws no head of its own`: there is no `h1`, and an `importResult` prop
    is not drawn.
  - Drop the tests that exercise the removed props: `pageHeader={false}`,
    "shows the flashed import result above the page", "shows no import
    result when none was flashed" and "renders badges beside the title".
    The import result stays pinned in
    `components/page/__tests__/list-page.test.tsx`, which already has a case
    for it.
- [ ] **Step 3: Run it to see it fail**
  Run: `ddev exec pnpm test resources/js/layouts`
  Expected: FAIL (`draws no head of its own`).
- [ ] **Step 4: Remove the props and the head** from `AppLayout`. Drop
  `pageHeader={false}` from the four scaffolds and the dashboard. Delete the
  two `form-card` files. Change the import dialog's comment to say that
  `ListPage` shows the result.
- [ ] **Step 5: Run the checks**
  Run: `ddev exec pnpm test`, then `ddev exec pnpm exec tsc --noEmit`, then
  `ddev exec pnpm build`
  Expected: PASS.
- [ ] **Step 6: Commit**
  `refactor(ui): remove the layout's own page head and the form card`

---

### Task 6: Wave check

- [ ] **Step 1: Run the whole gate**
  - `ddev exec pnpm test`
  - `ddev exec pnpm exec tsc --noEmit`
  - `ddev exec pnpm build`
  - `ddev artisan test`
  - `ddev exec vendor/bin/pint --test`
  - Expected: all pass.
- [ ] **Step 2: Grep for leftovers**
  - `grep -rn "PageHeader" resources/js --include=*.tsx | grep -v __tests__`
    Expected: only `components/page/page-head.tsx`.
  - `grep -rln "layouts/app-layout" resources/js --include=*.tsx | grep -v __tests__`
    Expected: only `components/page/*` and `pages/dashboard.tsx`.
  - `grep -rn "from '@noix-dev/brix-react'" resources/js/pages/{settings/index,qr-generator/index,errors/forbidden,my-items/index,my-items/acceptance,acceptance/respond}.tsx | grep -w Card`
    Expected: no hit.
- [ ] **Step 3: Drop unused keys.** For each key this wave stopped using,
  grep `resources/js`, `app/` and `resources/views`. Delete it from both
  languages only if nothing uses it, then run `ddev artisan lang:export`.
- [ ] **Step 4: Check the product name**
  Run: `git log -p main..HEAD | grep -ci <the reference product's name>`
  Expected: 0.
- [ ] **Step 5: Check in the browser** at 1440px dark and 820px light:
  - Dashboard:
    - as a superuser, the head shows both actions;
    - the due tiles show an edge where their count is above 0;
    - the status bars match the asset list's status filter counts.
  - Settings: switch through all six tabs, then save General once with no
    change. A toast confirms.
  - The QR generator, with download and print.
  - My items, with at least one item; the forbidden page.
  - An acceptance, in the app and through its signed guest link. **Do not
    answer it**, because that changes data.
  - Sign-in and set-password at 375px and 1440px: unchanged.
- [ ] **Step 6: Report.** List the findings, the Brix gaps and the browser
  results.
- [ ] **Step 7: Commit** `chore(i18n): drop the keys wave 5 stopped using`,
  if Step 3 removed any.

---

## Decisions taken while planning (to check)

- **"Asset ausgeben" opens the handover wizard** (`/app/handovers/create`).
  The bulk check-out page needs a selection from the asset list, so it
  cannot be a dashboard entry point.
- **No new "due and overdue" list block.** The mockup shows one, but the
  spec keeps today's blocks "as today". The four due tiles link to the
  filtered asset lists instead.
- **The dashboard keeps all eight tiles** in one grid. The mockup's five
  tiles would drop today's warranty tiles, and the spec keeps today's
  content.
- **The due edge is a local inset shadow** on role tokens. Brix's `StatTile`
  has no edge of its own; that is a finding for the report.
- **The guest acceptance page gets `PageHead`** with "Confirm receipt" as its
  `h1`. The item name moves to `h2`, matching the in-app page.
- **Settings tabs use the underline variant**, as the detail pages do. Each
  tab keeps its own form and Save; the tabs are not turned into one
  `FormPage`.
- **Sign-in and set-password are only checked.** They already use the split
  frame. Below 640px their brand region turns into a band with the logo and
  the claim. That is read as the spec's "drops below a breakpoint".
- **No 404 or 500 page.** The app has none today, and the spec names only the
  existing error page.
