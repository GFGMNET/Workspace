# Plan: Complete migration to Rust

**Draft** (16 Dec 2026) — from `docs/LIST.md`, point 1.

**Depends on plan REPO-STRUCTURE:** built only after REPO-STRUCTURE is done; all paths below are the new ones.

## 1) Name

Complete migration to Rust

## 2) Planned release version

Not set.

## 3) Feasible? Checked per function, with the result

One check: every JavaScript file in Git is replaced, then everything is built and tested on GitHub (Windows and Linux).
Every screen matches the picture he approved. Not run yet — checks run only at the maintainer's word.

- A. The app is written completely in Rust, no JavaScript — **not checked**
- B. A Rust editor replaces Monaco: open, edit and save a file, code colours, two files side by side — **not checked**
- C. A Rust part replaces Mermaid: it draws the example diagram `examples/home-lab/diagrams/network.mmd` — **not checked**
- D. A Rust part replaces highlight.js: code in a page gets its colours — **not checked**

Checked: 0 · Failed: 0 · Unchecked: 4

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
| 2 | The screens follow the layout reference `docs/LAYOUT-AND-DESIGN.md`, as close as Rust allows; every screen is approved by him as a picture drawn by the Rust window itself, before it is built (16 Dec 2026). Where Rust can't draw something of the reference exactly, the difference is listed for him to decide. |

## 7) Risks

None.

## 8) Detail workflow

For an LLM, step by step. Work on `main` only.

1. **List** every JavaScript file in Git and every workflow line that runs `node`. Done when: the list is in this plan.
2. **Choose** the Rust parts that replace the JavaScript libraries: the windows, the editor (today Monaco), Markdown
   pages, diagrams (today Mermaid) and code colours (today highlight.js); look up their current version.
   Done when: the choice with versions is in this plan.
3. **Pictures** of every screen, built in Rust from the layout reference and drawn by the Rust window itself, with a list
   of every difference to the reference. Done when: he has approved every picture.
4. **Build** the screens in Rust as approved; they use the Rust code directly. Rewrite the tests, checks and helper
   scripts in Rust. Done when: every screen matches its picture and the Rust tests are green.
5. **Remove** all JavaScript, the web page and the web server. Done when: no JavaScript file is left in Git.
6. **Docs:** update every document that names the removed parts.
7. **The check** of part 3, at his word.
