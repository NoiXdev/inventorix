# GUI overhaul: Brix 1.7 and a one-card page language

- **Date:** 2026-12-23
- **Status:** Approved (mockup approved 2026-12-23)
- **Mockup:** [`2026-12-23-gui-overhaul/mockup.html`](2026-12-23-gui-overhaul/mockup.html)
  (open it over http; the bar at the top switches page, light/dark and density)

## Intent

Inventorix works, but its pages read as a set of loose parts. A heading floats
above a separate table, every action is a button of the same weight, list rows
carry four icon buttons each, and a detail page is a side column, seven tabs
showing "(0)" and three boxes. The goal is to make the app feel calmer and
denser, so it reads as one product. Every page should follow the same small set
of rules, so that 150 pages do not give 150 answers.

There are two parts to the work:

1. Move from Brix 1.3.0 to **Brix 1.7.0**, and use what 1.4 to 1.7 added (the
   page header's `leading` slot, `SaveBar`, `DataTable` `flush`, pill `Tabs`,
   `RecordAvatar`, `RowActions`, table and page density).
2. Rebuild every page to one **page language**: one card per page, a shared head,
   and a fixed order of bands for list, detail and form pages.

## Goals

- Each list, detail and form page is **one card** that holds every part of it.
- One head shape across all pages. On a list or form page it has an icon tile.
  On a detail page it has a record square. Above the title sits an eyebrow,
  then the title with its badges or count, and the actions on the right with
  the main action last and filled.
- Detail pages show only the actions the record allows right now, and they say
  what must not be missed (an audit due, warranty expiring) above the tabs.
- Rows are opened by clicking them. Row actions live in one ⋯ menu, which a
  right-click also opens.
- Users can pick a table density and a page density, per browser.
- The app stays fully usable on the way there. Each rollout wave ships on its own.

## Non-goals

- **No new palette or theme.** The app keeps Brix's standard `noix` theme as it
  is. There are no per-area accent colours, because `noix` ships no accent sets
  and we do not add any.
- **No new features or data.** There are no comments or notes on records, and no
  new fields. The overhaul only reshapes what exists today.
- **No changes to Brix.** If a page needs something Brix 1.7 cannot draw, that is
  a finding to raise, not a reason to fork a component locally. See
  "Open points".
- **No change to backend behaviour**, routes or permissions. Pages may receive
  **small read-only additions** where this spec asks for an element. Examples:
  - the warning windows for the signal row;
  - a status type on the sidebar's status entries;
  - the per-status counts for the dashboard's "assets by status" block.

  No write path changes, except where an open decision below says otherwise.

## Anti-goals

The work is a failure, even if every page technically renders, when:

- the overhaul leaks the internal product it borrowed the page language from.
  Inventorix is a public repository, so code, comments, docs and commit
  messages name no other product;
- a page offers an action that the server would refuse, without saying why.
  Today's pattern stays: an action that is refused for a reason the user can
  act on is drawn disabled with that reason (`checkoutBlocker` with
  `DisabledReason`). What goes is the catalogue of actions that never apply
  to this record;
- a rollout wave leaves the app in a mixed state that cannot be released;
- tests are dropped or weakened to make a page pass.

## Constraints

- **Stack:** Laravel 13, Inertia v2, React 19 and TypeScript under `/app`, using
  `@noix-dev/brix-react`, `-core` and `-tokens`. All commands run in ddev.
- **Dependency pin:** all three Brix packages go to exactly `1.7.0`. The
  `package.json` pins exact versions today, and stays that way.
- **i18n:** every user-visible string goes through `t()` with keys in
  `resources/js/lang/{de,en}.json`. Both languages are kept complete.
- **Tests:** vitest and Testing Library for the frontend, Pest for any PHP. Page
  tests in `pages/**/__tests__` keep passing, or are updated with the page
  they test.
- **Accessibility:** the Brix components carry it. Pages must not undo it, for
  example by dropping a tab list's `listLabel`, a heading level, or a kebab's
  accessible name.

## Approaches considered

**Theme**

| Option | Trade-off | Decision |
|---|---|---|
| A. A new local Inventorix theme on Brix's theme contract | Fast and independent of Brix releases, but a second palette to maintain | Not chosen |
| B. A new theme inside Brix | Reusable, but every colour step waits for a Brix release | Not chosen |
| **C. Keep Brix's `noix` theme** | Nothing to maintain. The new look comes from page composition, not colour | **Chosen by the owner** |

**Rollout**

| Option | Trade-off | Decision |
|---|---|---|
| **1. Waves** | The foundation comes first (Brix 1.7, shell, shared page scaffolds), then page groups. Each wave is releasable | **Chosen (builder's recommendation, accepted with the mockup)** |
| 2. Big bang | One long branch over all pages. Uniform, but unmergeable for weeks and late feedback | Not chosen |

## The page language

The mockup is the reference for look and spacing. These rules are the contract.

### Shell

- `FrameSidebar` with Brix `NavSidebar` (216px, rail and drawer as Brix
  provides).
- **Groups fold.** Each `NavSection` can be collapsed, and the state is kept per
  browser. A folded group that holds the current page shows its head as active,
  so the current page is never hidden without a hint. This needs Brix
  `NavGroup` or a foldable section. See "Open points".
- **The status entries under Assets stay**, each with its count and a colour dot
  for the status type.
- **Regrouping:** the long "Inventar" group is split in two.
  - "Inventar": Assets, Wartungen, Lizenzen, Zubehör, Verbrauchsmaterial,
    Komponenten, Kits.
  - A new group "Stammdaten" (`nav.group.master_data`): Hersteller,
    Lieferanten, Standorte, Kategorien, Asset-Modelle, Abschreibungen.
- **Top bar:** a rail toggle and breadcrumbs on the left. Global search, QR scan,
  appearance and the user menu on the right. The top bar does not change in
  behaviour.
- **Canvas:** the page area sits on `--muted` in light mode and on
  `--background` in dark mode, so the white or dark card stands off it.

### The head (all page kinds)

A shared component `PageHead`, built on Brix `PageHeader`:

- **Leading:** list and form pages get an icon tile, 44px, the nav entry's icon
  on `--accent-tint`. Detail pages get a `RecordAvatar` (square), with the
  record's picture or its initials.
- **Eyebrow:** monospace and small, in `--primary`.
  - List page: the nav group label ("Inventar").
  - Detail and form pages: the record type plus its identifier, as a link to
    the list ("↑ Assets · INV-00421"). A detail page is often reached from a
    shared link, and without the eyebrow there is no way up.
- **Title:** the record's own name, never "Asset: …". On list pages the hit
  count for the current filters sits next to it.
- **Badges** next to the title, at most three, and only what changes how
  someone acts: the status, an archived flag, encryption, and similar.
- **Actions** on the right, ordered by how often they are used. The main action
  is last and filled ("＋ Asset erstellen"). On a detail page, Delete is last,
  red, and always asks first. Rare or bulk actions go into one menu
  ("Massenaktionen").
- The **label for the eyebrow and the icon come from the nav config**
  (`config/nav.ts`), looked up by route. The page and the menu then never
  disagree.

### List pages

One card holds, in this order:

1. **Head**, as above.
2. **Notices** about the list, such as a failed load or an import result.
3. **Filter bar** (Brix `FilterBar`): search first, then the filters.
   - Each filter stays **single-choice**, because the server's
     `TableQuery::applyFilters` takes one value per filter and that does not
     change.
   - Use the Brix control that fits a single choice, drawn the way Brix draws
     it. The dashed outline in the mockup is the mockup's own CSS; it is not
     rebuilt locally. If the look is wanted, raise it with Brix. `Spalten` sits at the right end.
   Under the bar, `ActiveFilters` shows one chip per active filter plus "Alle
   zurücksetzen". A default the list opens with is not shown as a chip.
4. **Bulk bar**, only while rows are selected: the count, the bulk actions, and
   "Auswahl aufheben".
5. **Table** (`DataTable` with `flush`): edge to edge under a line, with the
   header row on `--accent-tint`.
   - The first data columns are the identifier and the name. The name column
     shows the name in bold, with the model or a second key in muted text
     under it.
   - A click on a row opens the record (`rowHref`).
   - `rowActions` holds the per-row actions in the ⋯ menu, which a right-click
     also opens. There are no icon buttons per row.
   - Column choice, sorting, the expand panel and grouping work as before.
   - When columns are wider than the card, only the table scrolls, and the ⋯
     cell stays pinned.
6. **Paging** (Brix `Pagination` with `pageSizeSwitch` and `pageButtons`)
   inside the card, under the table.

### Detail pages

One card holds, in this order:

1. **Head**, as above. It has no left side column any more. The status moves
   into a badge and the status band, and the QR label is reached through a
   "QR drucken" action. The QR image is no longer shown on the page; the owner
   accepted this with the mockup.
2. **Status band.** Only for records with a state model: assets (checked out or
   checked in), licenses and kits where they can be checked out. The band shows
   the current state in words ("Ausgegeben an Lena Fischer seit 03.11.2026 ·
   Rückgabe erwartet 31.01.2027"), then **only the transitions allowed right
   now** (checkout or checkin, audit).
   - Whether a transition is allowed comes from what the page already
     receives: `can()` and the record's own state.
   - A transition that applies to this record but is blocked right now (for
     example checkout on an undeployable status) stays disabled with its
     reason, as today.
   - Anything that needs input opens the existing dialog or page.
   - A record without a state model leaves the band out.
3. **Signal row.** It holds what must not be missed before acting, as one
   line with two or three items at most. It is left out when there is nothing
   to show. The windows:
   - **Audit:** overdue, or due within `AlertSettings.audit_warning_days`.
   - **Expected checkin:** overdue, or due within
     `AlertSettings.checkin_warning_days`.
   - **Warranty:** ended, or ending within the largest value in
     `WarrantySettings.lead_days`. That is the day the first warranty reminder
     goes out, so page and mail agree.
   - The windows reach the detail page as a small read-only prop.
   - On accessory, consumable and component pages, which have no status band,
     a blocked action's reason also shows here.
4. **Main tabs** (`Tabs` `variant="underline"`, `kind="tabs"`): what the record
   *is*. The first tab is the overview, and it opens by default. The active tab
   is kept in the URL as `?tab=`; the first tab has no parameter. A tab whose
   count is 0 shows no count (no "(0)").
   - **Overview:** the master data as a description-list grid, two groups per
     row on wide screens. Asset groups: Allgemein, Standort & Zuweisung, Kauf,
     Eigene Felder.
   - **Further tabs** per record type, for an asset: Zubehör, Lizenzen,
     Komponenten, Anhänge. A tab that is expensive to fill loads when it is
     opened.
5. **Activity block**, below a thick separator (`border-t-8` in `--muted`)
   inside the same card. It holds what *happened around* the record, in a
   second tab bar (`variant="pill"`). For an asset that is Verlauf, Wartungen
   and Bestätigungen. Each record type takes the subset it has today.

### Form pages (create, edit, bulk)

One card holds, in this order:

1. **Head.** The eyebrow links back. On edit it reads "↑ Assets · INV-00421",
   and on create it reads "↑ Assets". The title says what you are doing
   ("Asset bearbeiten", "Asset erstellen").
2. **Sections:** from 1024px up, the heading and a one-line hint sit on the left
   (220px) and the fields on the right in a two-column grid. Wide controls
   (name, tags, notes) span both columns. Below 1024px the heading sits above
   the fields.
3. **SaveBar** (Brix 1.7), sticky at the foot of the card.
   - It is `persistent` and `single`: **one "Speichern"** that saves and leaves
     the form, as today. Every `store` and `update` keeps redirecting where it
     does now, so there is no server change.
   - The bar shows unsaved changes, saving and a failed save. A "saved" state
     is never seen, because the page is left.
   - There is no "Speichern und schließen" (decided by the owner, 2026-12-24).
   - "Abbrechen" sits in `secondary`. Discard shows while there are changes.

Bulk checkout, bulk checkin, bulk edit, the handover wizard and kit checkout use
the same card, head and SaveBar. A wizard keeps its steps inside the card.

### Dashboard

The dashboard is an overview, not a list, so it stays a grid. It gets the same
head (icon tile, eyebrow "Übersicht") with the two most frequent actions. Under
the head comes a row of stat tiles (Brix `StatTile`). A tile gets a coloured
edge only where something is due: audits, overdue checkins. Then the blocks
follow in cards: due and overdue items, expiring warranty, open maintenances
and latest documents, as today. One block is new, from the approved mockup:
"assets by status", which shows the counts per status as bars.

### Settings, auth and other pages

- **Settings** keeps its tab structure inside one card with the shared head.
- **Login and reset password** use Brix 1.7's split frame. Its brand region
  drops below a breakpoint. There is no other change.
- **QR generator, reports, my items, acceptance response, forbidden** get the
  shared head and one card. Their content stays as it is.

### Density

- The appearance control gains Brix's table-density and page-density groups,
  next to the colour mode.
- The choice is kept per browser with the existing `storagePrefix`
  (`inventorix`). Brix's own density rules apply, and Inventorix adds no
  density CSS of its own.
- For the page density to reach the detail and form cards, those cards carry
  Brix's page-shape marker (`data-brix-page-shape`).

## Building blocks

| Need | Brix 1.7 | Inventorix wrapper |
|---|---|---|
| Head | `PageHeader` (`leading`, `badges`, `actions`) | `PageHead` (icon or avatar, eyebrow from nav, count) |
| One card | `Card`, flush variant if 1.7 has it, else a local class | `PageCard` |
| List shell | `FilterBar`, `ActiveFilters`, `DataTable` `flush`, `Pagination` | `ListPage` (head, notices, filters, bulk, table, paging) |
| Row actions | `DataTable` `rowActions` | per-page action builders replace the icon cells |
| Detail shell | `Tabs` underline and pill, `RecordAvatar`, `DescriptionList` | `DetailPage` (head, band, signal, tabs, activity) |
| Form shell | `SaveBar`, `FormField` | `FormPage`, sections via `FormSection` |
| Density | `AppearancePicker` groups | `AppearanceControl` |

`components/data-table/data-table.tsx` and `form/form-card.tsx` either become
the new wrappers or are replaced by them. That is the builder's call, but there
are not two ways left at the end.

## Rollout waves

Each wave ends green (vitest, Pest, `tsc`, `pnpm build`) and is releasable.

0. **Brix 1.7.0.** Bump the three packages, fix whatever the bump breaks, and
   change nothing visible on purpose.
1. **Foundation:** canvas, sidebar (foldable groups, the Stammdaten split),
   `PageHead`, `PageCard`, `ListPage`, `DetailPage` and `FormPage`, the density
   control. The asset pages are the pilot: list, detail, create and edit.
2. **Inventar:** the remaining asset pages (bulk pages, audit scan), then
   licenses, accessories, consumables, components, kits and maintenances.
3. **Stammdaten:** manufacturers, suppliers, locations, categories, asset models
   and depreciations. These are mostly list and form pages.
4. **Verwaltung, Betrieb and Berichte:** users (including offboarding),
   departments, groups, status labels, custom fields and fieldsets, handovers,
   acceptances and reports.
5. **The rest:** dashboard, settings, my items, acceptance response, QR
   generator, auth pages and error pages.

Once wave 5 is in, no page renders the old `AppLayout` head path any more, and
the old path is removed.

## Open points for the builder

- **Foldable nav groups.** Check whether Brix 1.7's `NavSection` or `NavGroup`
  can fold a band and show the "folded but holds the current page" state. If it
  cannot, raise it as a Brix issue. Until then, ship non-folding groups rather
  than fork the component.
- **A card for list pages.** Check whether 1.7 already has the flush card (it was
  proposed in Brix stage 18, after the 1.7.0 tag). If not, use a local
  `PageCard` class made of tokens only.
- **Status band per record type.** Map out which record types have a state
  model and which transitions each can show. Assets, licenses (seats) and kits
  are known. Accessories, consumables and components show stock rather than a
  state, and get no band.

## Decisions taken by the builder (to check)

- The rollout runs in waves, with the asset pages as the pilot.
- The "Stammdaten" group splits off "Inventar".
- Density is stored per browser, not per account.
- Zero counts are hidden on tabs.
- The dashboard stays a grid rather than one card.
- Refused actions that apply to the record stay disabled with their reason.
  Only actions that never apply disappear.
- Filters stay single-choice and keep Brix's own look. There is no local
  dashed trigger.
- The warranty signal uses the largest `lead_days` value, and audit and
  checkin use the `AlertSettings` warning days.
- Small read-only prop additions are allowed where the spec asks for an
  element: the signal windows, the status type on the sidebar entries, and the
  counts for "assets by status", which is a new dashboard block taken from the
  approved mockup.
