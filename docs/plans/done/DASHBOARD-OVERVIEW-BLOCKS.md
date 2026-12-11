# Plan: Dashboard: the old Overview parts as blocks

**Ready 2 Deploy** (approved by the maintainer on 7 Dec 2026: "yes ready 2 deploy") · built on 7 Dec 2026 · **Released in 1.0.3** (8 Dec 2026). An upgrade of the feature Dashboard (plan [Dashboard](DASHBOARD.md), released in 1.0.1).

## 1) Name

Dashboard: the old Overview parts as blocks

## 2) Planned release version

1.0.3 (maintainer, 7 Dec 2026: "next will be 1.0.3").

## 3) Feasible? Checked per function, with the result

Checked on a test page with the app's real styles, in Chromium and WebKit, and with the 1.0 app server and the example
projects, on Windows and Linux. Check: `docs/plans/checks/dashboard-overview-blocks-check.js` — GitHub Actions
"Plan checks", plan = dashboard-overview-blocks (run 47824540133, 7 Dec 2026: 57 steps on each system, none failed).
Saving was checked with the small change of step 4 in part 8c, which is on the branch `check/dashboard-overview-blocks`,
not on `main`.

- The four old parts are in the drop-down of "Add block" — **OK**
- Each one looks and works exactly as it does today (same entries, same texts, same links; no settings) — **OK**
- They are added, moved, resized and removed like every block — **OK**
- They are saved with the dashboard and loaded again; a feature block next to them works as before — **OK**
- The old dashboard is gone from the Overview; the dashboard is empty by default — **OK** on the test page (the app's own screen is changed only when it is built)

Checked: 5 · Failed: 0 · Unchecked: 0

Pictures from the test page: the window "Add block" — [dashboard-overview-add.png](../img/dashboard-overview-add.png);
the Overview with the four parts and one feature block — [dashboard-overview-blocks.png](../img/dashboard-overview-blocks.png).

## 4) Description

The maintainer, 7 Dec 2026:

- In 1.0.1 a dynamic dashboard for the project was added. This part is working.
- Under Overview there is on top the new dashboard, which is empty by default (which is what he wanted), and below it the old dashboard.
- Remove the old dashboard, but add the widgets which are in there, to be able to select them in the dynamic dashboard.
- On the dynamic dashboard there is a drop-down: add an entry for every one of the old ones.
- "I want them as they are, just in the dynamic section to add to the dashboard, nothing more." As they are now they have no filter.

How Claude understood it (told to the maintainer the same day, his answer: "correct"):

1. The drop-down in "Add block" gets four entries: **Tiles**, **Coming up**, **Open tasks**, **Recently changed**.
2. Each one looks and works exactly as it does today. No filter, no other settings.
3. In the dashboard they can be added, moved, resized and removed like every block.
4. The old dashboard below is removed. Nothing more.

How it is today (read from the code, for comparison). The old dashboard below the new one has four parts:

| Part | What it shows today |
|---|---|
| Tiles | one small box per feature of the project, with its count; a click opens the tab |
| Coming up | dates in the next 30 days from calendar events and date fields like "due"; overdue tasks are marked |
| Open tasks | cards of a kanban feature that are not in the last column, with status and owner (20 at most, with "20 of N") |
| Recently changed | the 12 entries changed last, with the feature and how long ago |

## 5) Open points, only about this feature

None. The maintainer answered them on 7 Dec 2026; they are decisions 1 to 6 now. Two points he left to Claude
("makes no sense to ask"): how such a block is written in `project.yaml`, and the pictures — see part 8.

## 6) Decisions, only about this feature

| id | decision |
|---|---|
| 1 | The old dashboard (all four parts) is removed from the Overview. Nothing more is removed. |
| 2 | The drop-down in "Add block" gets one entry for each old part: Tiles, Coming up, Open tasks, Recently changed. |
| 3 | Each one looks and works exactly as it does today: no filter, no other settings. |
| 4 | In the dashboard they are added, moved, resized and removed like every block. |
| 5 | The dynamic dashboard stays as it is and is empty by default — after the update also in existing projects, until someone adds blocks. |
| 6 | The setting `overview: false` (hides the Overview tab) is not touched. |
| 7 | Version 1.0.3. |

## 7) Risks

| id | risk | suggestion |
|---|---|---|
| 1 | Someone who updates opens a project and the Overview is empty. He may think something is lost. | Say it in the release notes of 1.0.3 under "Before you update", with the steps to add the four blocks. |
| 2 | The home page ("Coming up in all projects") and the reminders get their dates from the same part of the program as the old dashboard. | That part of the program stays. Only the old screen parts on the Overview are removed. |
| 3 | Three test files use the Overview (`tests/ui/layout.test.js`, `tests/contract/items.test.js`, `tests/contract/services.test.js`). | Look at them when building; change only what tests the removed screen parts. |
| 4 | An old part had as much room as it needed. A block has a fixed size, so a long list does not fit. | The content scrolls inside the block; the user can make the block bigger. |

## 8) Detail workflow

### 8a) Flow diagram

```mermaid
flowchart TD
  A[Project → Overview tab] --> B[Dynamic dashboard, empty by default]
  B --> C{Edit}
  C --> D[Add block → What: Tiles, Coming up, Open tasks, Recently changed, or a feature]
  D --> E[Move, resize, remove like every block]
  E --> F[Save]
  F --> G[project.yaml: dashboard:]
  G --> H[Overview shows only the blocks]
```

### 8b) The YAML file (Claude's choice, left to it by the maintainer)

```yaml
dashboard:
  - what: overview      # one of the four old parts
    show: upcoming      # tiles | upcoming | open | recent
    x: 0
    y: 0
    w: 2
    h: 3
  - what: tasks         # a feature block, as before
    show: number
    x: 2
    y: 0
    w: 1
    h: 1
```

A feature can't be called `overview` (it is a project setting), so nothing can clash.

### 8c) How it is done

| id | desc |
|---|---|
| 1 | Overview tab (`app/public/app.js`, `renderOverview`): the tiles and the three lists are no longer drawn below the dashboard (decision 1). The small line about `overview: false` stays (decision 6). |
| 2 | "Add block": the list **What** gets the four entries above the project's features; for them the fields Show as, Filter and How many are not shown (decisions 2, 3). |
| 3 | A block of an old part is drawn with the same code and the same data as the old part (decision 3). Size when added: Tiles 4 wide and 2 high (3 high with more than 6 features), the lists 2 wide and 3 high (Claude's choice); it can be changed like every block (decision 4). |
| 4 | Saving (`set_dashboard` in `rust/crates/pw-core/src/projects.rs`): a block `what: overview` with `show:` one of the four is accepted; everything else as before. |
| 5 | Two new style rules at the end of `app.css` (the content of such a block scrolls inside it — risk 4). No existing rule changes. |
| 6 | Contract test in `tests/contract/dashboard.test.js`; tests of risk 3 looked at. |
| 7 | Docs: wiki page *Dashboard* for 1.0.3, DESIGN.md, REQUIREMENTS.md, release notes `docs/releases/v1.0.3.md` (risk 1), `docs/readme-next/README.md`. |
