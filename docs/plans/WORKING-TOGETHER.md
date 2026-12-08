# Plan: Working together on the same project

**Draft** (8 Dec 2026) — not approved, nothing checked, nothing built. Comes from the vote idea #122 and the maintainer's meeting of 8 Dec 2026.

## 1) Name

Working together on the same project

## 2) Planned release version

Not decided (maintainer, 8 Dec 2026: "for the version i am currently not sure. i want to see first the plan").

## 3) Feasible? Checked per function, with the result

| # | Function | Result |
|---|---|---|
| 1 | Several people work in the same project at the same time | **not checked yet** |
| 2 | Several people work on the same file at the same time | **not checked yet** |

Checked: 0 · OK: 0 · Failed: 0 · Unchecked: 2

- No check is written and none was started. Which checks to run is open point 6.

## 4) Description

The maintainer, 8 Dec 2026, after showing the beta to his users (about 45):

- They mentioned the open idea on GitHub (#122) to work together.
- "It would be nice to work together on bigger projects."
- "Just the idea if it is possible to work on the same files or same project at the time."
- Asked whether they mean several people in one project on different files, or typing in the same file together: "actually they mean both".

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

1. **How do the people share a project today?** OneDrive, a network drive, or something else? What can be built and checked depends on it.
2. **Function 1 — two people save the same file anyway. What should the app do?** (They work on different files, but it will happen, and not every file is text: pictures, `project.yaml`.)
3. **Function 2 — is a shared server allowed, and where would it run?** Typing in the same file together needs one place that all the apps connect to. Today there is none, and the security rule says the app talks only to its own PC. Without your decision on this, function 2 can't be planned.
4. **Function 2 — for which content?** Only text (wiki pages, knowledge, scripts, the Editor), or also tasks on the board, tables, diagrams?
5. **Should people see who else is in the project or in the file?** That needs a name per person; the app has none today.
6. **Checks (proposal, nothing started):**
   - a) Two apps on one shared folder on the same test machine (Windows and Linux): a change by one arrives at the other, and nothing is lost.
   - b) The same over a real network drive or OneDrive can't be checked on GitHub — only you or your testers can try that.
   - c) For function 2: a small test page where two browser windows type in the same text.
7. **One plan or two?** Function 1 and function 2 are very different in size. They could be two plans, so the smaller one does not wait for the bigger one.

## 6) Decisions, only about this feature

1. Both are meant: the same project at the same time, and the same file at the same time (maintainer, 8 Dec 2026: "actually they mean both").
2. The three things named in the vote issue #122 — a warning when someone else has the page open, secrets per person, personal settings per person — are **not** what was asked for (maintainer, 8 Dec 2026: "basicly none of that what you mention just the idea if it possible to work on the same files or same project at the time").
3. The version is not decided. He wants to see the plan first.

## 7) Risks

- **Lost changes through the sharing tool.** OneDrive and network drives bring changes late and sometimes make conflict copies. The app can't control that.
- **Security.** A server that other PCs can reach is a new way into the app. Today there is none, on purpose.
- **Size.** Function 2 would be the biggest change since 1.0: a new part of the program, and changes to every screen that edits content.
- **Never tried on shared drives.** Whether the app notices changes that arrive over OneDrive or a network drive is not known.
- **Secrets and settings stay shared** in a shared `data` folder, as the FAQ says today (decision 2).
- **The look is fixed.** Anything new on a screen (for example who else is in a file) needs pictures you approve first.

## 8) Detail workflow

Not written yet. The steps depend on the answers to part 5.

By the plan rules: your answers → the plan is updated → checks, when you say so → results into part 3 → you approve (Ready 2 Deploy) → build.
