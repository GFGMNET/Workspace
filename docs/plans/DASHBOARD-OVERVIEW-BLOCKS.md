# Plan: Dashboard: the old Overview parts as blocks

**Draft** (7 Dec 2026) — not approved, nothing is built. An upgrade of the feature Dashboard (plan [Dashboard](DASHBOARD.md), released in 1.0.1).

## 1) Name

Dashboard: the old Overview parts as blocks

## 2) Planned release version

1.0.3 (maintainer, 7 Dec 2026: "next will be 1.0.3").

## 3) Feasible? Checked per function, with the result

Not checked yet. The check is written when the open points in part 5 are answered, because it depends on the answers.

- The old dashboard is gone from the Overview — **not checked**
- The four old parts can be chosen in the dynamic dashboard — **not checked**
- The dynamic dashboard works as before and is empty by default — **not checked**

Checked: 0 · Failed: 0 · Unchecked: 3

## 4) Description

The maintainer, 7 Dec 2026:

- In 1.0.1 a dynamic dashboard for the project was added. This part is working.
- Under Overview there is on top the new dashboard, which is empty by default (which is what he wanted), and below it the old dashboard.
- Remove the old dashboard, but add the widgets which are in there, to be able to select them in the dynamic dashboard.

How Claude understood it (told to the maintainer the same day, his answer: "correct"):

- Remove the old dashboard (all four parts) from the Overview.
- Make these four selectable as blocks under "Add block" in the dynamic dashboard.
- The dynamic dashboard stays as it is and is still empty by default.
- After the update the Overview is empty in every project, also in existing ones, until someone adds blocks.

How it is today (read from the code, for comparison). The old dashboard below the new one has four parts:

| Part | What it shows today |
|---|---|
| Tiles | one small box per feature of the project, with its count; a click opens the tab |
| Coming up | dates in the next 30 days from calendar events and date fields like "due"; overdue tasks are marked |
| Open tasks | cards of a kanban feature that are not in the last column, with status and owner (20 at most, with "20 of N") |
| Recently changed | the 12 entries changed last, with the feature and how long ago |

Below them is one small line: "This overview is built in. Hide it with overview: false in project.yaml."

## 5) Open points, only about this feature

Each one has Claude's suggestion. None of them is decided.

| id | question | suggestion |
|---|---|---|
| 1 | How are the four parts chosen in "Add block"? | The list **What** gets four more entries above the project's features: *Tiles*, *Coming up*, *Open tasks*, *Recently changed*. |
| 2 | Tiles: one block with all tiles together, or something else? (One feature as a number is already possible today: What = the feature, Show as = Number.) | One block that shows all tiles together, as today. |
| 3 | What do **Show as**, **Filter** and **How many** do for these four blocks? | Show as and Filter are not used for them. How many is used for the three lists. Coming up keeps the next 30 days. |
| 4 | Which size does such a block have when it is added? | Tiles: 4 wide, 1 high. The three lists: 2 wide, 2 high. It can be changed like every block. |
| 5 | The small line "This overview is built in. Hide it with overview: false in project.yaml." — does it stay? | It goes away with the old dashboard. `overview: false` still hides the tab. |
| 6 | How is such a block written in `project.yaml`? | `what: overview` and `show: tiles`, `upcoming`, `open` or `recent`. A feature can't be called `overview`, so nothing can clash. |
| 7 | The picture of the changed "Add block" window (plans show screens as pictures). | Claude makes it together with the check, after the answers above. |

## 6) Decisions, only about this feature

| id | decision |
|---|---|
| 1 | The old dashboard (all four parts) is removed from the Overview. |
| 2 | The four parts can be selected as blocks in the dynamic dashboard. |
| 3 | The dynamic dashboard stays as it is and is empty by default. |
| 4 | After the update the Overview is empty in every project, also in existing ones, until someone adds blocks. |
| 5 | Version 1.0.3. |

## 7) Risks

| id | risk | suggestion |
|---|---|---|
| 1 | Someone who updates opens a project and the Overview is empty. He may think something is lost. | Say it in the release notes of 1.0.3 under "Before you update", with the steps to add the four blocks. |
| 2 | The home page ("Coming up in all projects") and the reminders get their dates from the same part of the program as the old dashboard. | That part of the program stays. Only the old screen parts on the Overview are removed. |
| 3 | Three test files use the Overview (`tests/ui/layout.test.js`, `tests/contract/items.test.js`, `tests/contract/services.test.js`). | Look at them when building; change only what tests the removed screen parts. |

## 8) Detail workflow

Written out when the open points in part 5 are answered. What follows from the decisions so far:

### 8a) Flow diagram

```mermaid
flowchart TD
  A[Project → Overview tab] --> B[Dynamic dashboard, empty by default]
  B --> C{Edit}
  C --> D[Add block: a feature, or one of the four old parts]
  D --> E[Save]
  E --> F[project.yaml: dashboard:]
  F --> G[Overview shows only the blocks]
```

### 8b) How it is done

| id | desc |
|---|---|
| 1 | Overview tab (`app/public/app.js`, `renderOverview`): the tiles and the three lists are no longer drawn below the dashboard (decision 1). |
| 2 | "Add block" offers the four old parts (decision 2) — how: open points 1 to 4 and 6. |
| 3 | Nothing else in the dynamic dashboard changes (decision 3); no block is added by itself (decision 4). |
| 4 | Docs: wiki page *Dashboard* for 1.0.3, DESIGN.md, REQUIREMENTS.md, release notes `docs/releases/v1.0.3.md`, `docs/readme-next/README.md`. |
