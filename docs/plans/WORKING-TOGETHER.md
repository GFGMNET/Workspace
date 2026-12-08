# Plan: Working together on the same project

**Draft** (8 Dec 2026) — not approved, nothing checked, nothing built. Comes from the vote idea #122 and the maintainer's meeting of 8 Dec 2026.

## 1) Name

Working together on the same project

## 2) Planned release version

Not decided (maintainer, 8 Dec 2026: "for the version i am currently not sure. i want to see first the plan").

## 3) Feasible? Checked per function, with the result

| # | Function | Result |
|---|---|---|
| 1 | Several people work in the same project at the same time, on different files | **not checked yet** |
| 2 | Several people work on the same file at the same time, and both people's changes are kept | **not checked yet** |
| 3 | It works with any way of sharing the folder (network drive, DAV, OneDrive, whatever the user wants) | **not checked yet** |

Checked: 0 · OK: 0 · Failed: 0 · Unchecked: 3

- No check is written and none was started. Which checks to run is open point 3.

## 4) Description

The maintainer, 8 Dec 2026, after showing the beta to his users (about 45):

- They mentioned the open idea on GitHub (#122) to work together.
- "It would be nice to work together on bigger projects."
- "Just the idea if it is possible to work on the same files or same project at the time."
- Asked whether they mean several people in one project on different files, or typing in the same file together: "actually they mean both".
- How the folder is shared "is not important as this should be variable, so every user can share this over network drive, dav, onedrive or whatever he/she wants".
- "The goal is that multiple users can work together": on the same file, both changes are updated; or on different files in the same project.

How it is today (read from the code and the wiki FAQ, not tried):

| What | Today |
|---|---|
| Who runs what | Every person runs the app on their own PC. There is no shared server. |
| How people share | Only through a shared `data` folder (OneDrive, a network drive). |
| Saving | The app does not look whether someone else changed the file in the meantime. The last save wins; the other person's changes are gone without a warning. |
| Seeing changes | The app notices when a file in its `data` folder changes and refreshes the screen. Whether that also happens for changes that arrive over OneDrive or a network drive was never tried. |
| The app's address | The app talks only to its own PC (`127.0.0.1`). Nobody else can connect to it. This is one of the security rules. |
| People | The app does not know who is using it. There are no users and no sign-in. |

## 5) Open points, only about this feature

1. **When does a person see the other's change?** With sharing over any folder, a change arrives when the sharing tool has brought the file — seconds or minutes later, not letter by letter while the other types. Is that what is meant?
2. **Two changes that the app can't put together** — both people changed the same line of a text, or the same picture or other file that is not text. What should happen then?
3. **Checks (proposal, nothing started):**
   - a) Two apps on one shared folder on the same test machine (Windows and Linux): different files, and the same file — both changes are there afterwards.
   - b) A real network drive, DAV or OneDrive can't be checked on GitHub — only you or your testers can try that.

## 6) Decisions, only about this feature

1. Both are meant: the same project at the same time, and the same file at the same time (maintainer, 8 Dec 2026: "actually they mean both").
2. The three things named in the vote issue #122 — a warning when someone else has the page open, secrets per person, personal settings per person — are **not** what was asked for (maintainer, 8 Dec 2026: "basicly none of that what you mention just the idea if it possible to work on the same files or same project at the time").
3. The version is not decided. He wants to see the plan first.
4. How the folder is shared is the user's choice — network drive, DAV, OneDrive or anything else. The app must not depend on one of them (maintainer, 8 Dec 2026).
5. Two people in the same file: both changes are kept (maintainer, 8 Dec 2026: "same file both changes are update").

## 7) Risks

- **The sharing tool is not in the app's hands.** Network drives, DAV and OneDrive bring changes late, each in its own way, and some make conflict copies. The app can't control that, and it can't be tried with every tool.
- **Changes that can't be put together** (open point 2) will happen; whatever is decided there must never lose anything silently.
- **Never tried on shared drives.** Whether the app notices changes that arrive over OneDrive or a network drive is not known.
- **Secrets and settings stay shared** in a shared `data` folder, as the FAQ says today (decision 2).
- **The look is fixed.** Anything new on a screen (for example who else is in a file) needs pictures you approve first.

## 8) Detail workflow

Not written yet. The steps depend on the answers to part 5.

By the plan rules: your answers → the plan is updated → checks, when you say so → results into part 3 → you approve (Ready 2 Deploy) → build.
