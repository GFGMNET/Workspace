# Plan: Complete migration to Rust

**Draft** (16 Dec 2026) — from `docs/LIST.md`, point 1.

**Depends on plan REPO-STRUCTURE:** built only after REPO-STRUCTURE is done; all paths below are the new ones.

## 1) Name

Complete migration to Rust

## 2) Planned release version

Not set.

## 3) Feasible? Checked per function, with the result

The check tries the uncertain parts — the JavaScript libraries that need a Rust replacement — for real, on GitHub
(Windows and Linux). Not run yet — checks run only at the maintainer's word.

- A. Monaco: a Rust editor opens, edits and saves a file, with code colours, two files side by side — **not checked**
- B. Mermaid: a Rust part draws the example diagram `examples/home-lab/diagrams/network.mmd` — **not checked**
- C. highlight.js: a Rust part gives code in a page its colours — **not checked**

Checked: 0 · Failed: 0 · Unchecked: 3

## 4) Description

The maintainer, 16 Dec 2026: replace JavaScript in total. A clean app written completely in Rust, nothing old kept.
The screens follow the layout reference `docs/LAYOUT-AND-DESIGN.md`, as close as Rust allows; he approves every screen
as a picture drawn by the Rust window itself.

JavaScript in Git: the screens and their libraries (`app/public/`), the tests (`dev/tests/`), the plan checks
(`dev/checks/`), the helper scripts (`dev/tools/`).

## 5) Open points, only about this feature

None.

## 6) Decisions, only about this feature

| id | decision |
|---|---|
| 1 | JavaScript is replaced in total; nothing old is kept (16 Dec 2026). |
| 2 | The screens follow the layout reference `docs/LAYOUT-AND-DESIGN.md`, as close as Rust allows (16 Dec 2026). |
| 3 | The way (the maintainer, 16 Dec 2026): check the uncertain parts (Monaco, Mermaid, highlight.js); if they work in Rust, convert everything to Rust in a test environment, make the screens, list every picture with a link, and wait until he confirms the screens. |

## 7) Risks

None.

## 8) Detail workflow

1. **Check** the uncertain parts (part 3). If one fails: stop and tell him.
2. **Test environment:** convert everything to Rust there — screens, tests, checks, helper scripts; no JavaScript left.
   `main` stays as it is until he confirms.
3. **Screens:** a picture of every screen, drawn by the converted Rust app.
4. **List** of every picture with its link, uploaded for him.
5. **Wait** until he confirms the screens.
