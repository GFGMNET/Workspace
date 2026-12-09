# Plan: Screens in Rust

**Draft** (9 Dec 2026) — not approved, nothing checked, nothing built. Issue #136.

## 1) Name

Screens in Rust

## 2) Planned release version

1.0.5 — the open version (open until the end of Tuesday 15 Dec 2026). By the rule a plan that is not Ready 2 Deploy when its
version is closed moves to the next version.

## 3) Feasible? Checked per function, with the result

| # | Function | Result |
|---|---|---|
| 1 | The app's own screens are written in Rust; the 5 JavaScript screen files go away | **not checked yet** |
| 2 | The Editor (Monaco), the charts (Mermaid) and the code colouring (highlight.js) stay as they are and keep working inside the Rust screens | **not checked yet** |
| 3 | For the user nothing changes: same functions, same look — and every screen is shown to the maintainer as a picture, old next to new, because the look could change | **not checked yet** |

Checked: 0 · OK: 0 · Failed: 0 · Unchecked: 3

No check is written and none was started; that waits for the maintainer's word.

What the check would try (the real app, no stand-in): one real screen of the app built in Rust and shown in the app's own
window engines (WebKit on Linux, Edge/WebView2 on Windows), with the real app server behind it —

- function 1: the screen opens, shows the project's real data and can save a change;
- function 2: a file opens in the Editor from inside that Rust screen, a chart is drawn and code is coloured;
- function 3: pictures of the screen, old and new, taken by the check and put side by side into `docs/plans/img/`.

## 4) Description

The maintainer, 9 Dec 2026:

- "The app should contain actually not java, it should be rust."
- "The case would be actually to replace java with rust so everything is one language rather than 2."
- "The worry is actually security and the maintaining part."
- "For me it makes sense to migrate to 1 language for easy to maintain — for example, let's say we develop this now
  without an agent, by ourselves."
- "If 2 parts cannot become rust, then these 2 would not be rust, but the rest would, which simplifies the whole code base."
- "As these could be also layout changes, we need a lot of screens."

So: everything the project writes itself for the screens becomes Rust. The parts made by others that only exist in
JavaScript — the Editor (Monaco), Mermaid, highlight.js — stay. The user should notice nothing; because the look could
still change somewhere, the maintainer gets pictures of every screen.

The screens there are today (each needs its pictures):

| Where | Screens |
|---|---|
| Outside a project | All projects (start) · Features · Explorer (all files) · Help · Search · Settings and Secrets · the update window |
| In every project | Overview (dynamic dashboard) · Files / Editor · the two app layouts (menu left, menu on top) |
| The ways a feature is shown | pages (Wiki) · cards (Knowledge, MCP) · table · board (Tasks) · calendar · map · org chart · picture grid (Gallery) · code files (Scripts) · diagram · chat · Ticket system · Version control · the blog and e-book layouts |

## 5) Open points, only about this feature

1. Today the screens are files in the app's folder that someone can open and change with a text editor (your decision for
   1.0: "screens stay as files on disk"). Rust screens are packed into one file that can't be read or changed by hand. Is
   that OK?
2. Do you want all screens changed in one version, or screen by screen over several versions (then old and new screens
   live next to each other for a while, and you get the pictures in smaller portions)?
3. Where a screen in Rust can't look exactly as today: do you want to decide each such place from the pictures before it
   is built in, or only see all pictures at the end?

## 6) Decisions, only about this feature

| id | decision |
|---|---|
| 1 | The app's own screens are rewritten in Rust; one language for what the project writes itself (maintainer, 9 Dec 2026). |
| 2 | What exists only in JavaScript and is made by others stays JavaScript: the Editor (Monaco), Mermaid, highlight.js (maintainer, 9 Dec 2026). |
| 3 | The reasons are security and maintaining, also for a team that works without an assistant (maintainer, 9 Dec 2026). That fewer people know Rust for screens, and that two parts stay JavaScript, are not reasons against it. |
| 4 | Because the look could change, a lot of screen pictures are needed (maintainer, 9 Dec 2026). |

## 7) Risks

Not rated — the maintainer rates each risk himself (1 major, 2 normal, 3 minor).

| # | Risk | Rating |
|---|---|---|
| 1 | Something that works today works differently or not at all after the rewrite, and nobody notices before the release, because every screen is written again from zero. | |
| 2 | The screen tests (`tests/ui/`) are written for today's screens. While they are rewritten too, the safety net for the screens has holes. | |
| 3 | A screen can't be made to look exactly as today (see open point 3). | |
| 4 | The Editor, Mermaid or highlight.js don't work together with a Rust screen as smoothly as with today's screens (typing, saving, two files side by side, the live view of Working together). | |
| 5 | The app starts slower or gets bigger. Not measured. | |

## 8) Detail workflow

**Chosen by Claude** (how it is built — not the maintainer's words, not questions to him). Nothing of it is tried.

- The app's window is a built-in browser, and it stays one (that is how Tauri works). Rust for screens is translated into
  WebAssembly, a form the window can run. Tauri's own documentation describes this way
  (<https://v2.tauri.app/start/frontend/leptos/>).
- A very small JavaScript starter stays in any case: the window needs it to load the Rust screens, and the Editor, Mermaid
  and highlight.js are called through it. It is made by the build tool, not written by hand.
- Which helper library for Rust screens is used (the known ones are Leptos, Dioxus and Yew) is decided in the check, by
  trying the one real screen. Not chosen yet, no version named.
- The look (`app/public/app.css`, the rules in `docs/LAYOUT-AND-DESIGN.md`) is taken over unchanged; only what draws the
  screens changes.
- The Rust program behind the screens (`pw-core`, `pw-server`) and its safety rules stay as they are.
- Building: the new libraries have to be added to the branch `rust-vendor` first (workflow *Rust vendor branch*); the
  screens can't be built in Claude's environment until then, only on GitHub.
- Pictures: the check and later the screen tests take them in the app's window engines and put them into
  `docs/plans/img/` as pairs, old and new. Pictures of today's screens could not be made in Claude's environment on
  9 Dec 2026 (the browser there hangs on the app's pages); they come from GitHub.
- Order of work, if screen by screen (open point 2): the simple screens first, the Editor screen and the Chat last.
- Documents: `docs/DESIGN.md`, `docs/LAYOUT-AND-DESIGN.md`, `docs/AGENT-GUIDE.md`, `CLAUDE.md` ("What this is"), the
  release notes; the screen tests in `tests/ui/`.

By the plan rules: he answers the open points and rates the risks → the check, when he says so → results into part 3 →
he approves (Ready 2 Deploy) → build.
