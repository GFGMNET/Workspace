# Plan: Working together on the same project

**Ready 2 Deploy** (8 Dec 2026, 11:26 — the maintainer: "Plan: Working together on the same project is ready 2 deploy"). **Built on 8 Dec 2026 · Released in 1.0.4** (8 Dec 2026, by fast track at the maintainer's word) — except one step: old change files are not put together yet. See "How far the build is" at the end of part 8. Checked on 8 Dec 2026 with a trial version of the solution, not with the app (part 3). No open points (part 5). What the check did not cover (part 3) is Claude's to work out in the build. **No risk is rated major any more: risks 1, 3 and 4 were taken out on the maintainer's word on 8 Dec 2026 (obsolete with the changed solution), the three that are left are rated minor by him.** Comes from the vote idea #122 and the maintainer's meeting of 8 Dec 2026.

## 1) Name

Working together on the same project

## 2) Planned release version

Not decided (maintainer, 8 Dec 2026: "for the version i am currently not sure. i want to see first the plan"). He did not name one when he approved the plan; by the rules it went into the open version. **1.0.4** — closed and released by fast track on 8 Dec 2026 at his word ("close the release and fast track for this as well, if possible today and asap").

## 3) Feasible? Checked per function, with the result

| # | Function | Result |
|---|---|---|
| 1 | Several people work in the same project at the same time, on different files | **OK** (trial version) |
| 2 | Several people work on the same file at the same time, and both people's changes are kept | **OK** (trial version) |
| 3 | It works with any way of sharing the folder (network drive, DAV, OneDrive, whatever the user wants) | **OK** with one shared folder and with a stand-in for a sharing tool (files carried late, in any order, half first). No real network drive, DAV or OneDrive was used |
| 4 | Nothing is ever lost: where the app can't put two changes together by itself, both are kept | **OK** (trial version) |
| 5 | A YAML file that lies with the program says where the data folder is. It travels with the program when someone copies it to another PC. Without it the data folder stays in the program's folder. Inside the program it uses what is already there for `WORKSPACE_DIR` | **OK** (trial version; the update was tried with the copy step the app's updater really runs) |
| 6 | An older app that opens a data folder already used by a newer app says so and asks for the update, instead of working on it — *added by Claude on 8 Dec 2026 to take a risk down (part 7), not the maintainer's words* | **OK** (trial version) |
| 7 | Working together needs no notification and no troubleshooting of the shared medium by the user: it just works | **OK** (trial version) |
| 8 | A person who has a file open sees the changes of the others appear in it while they work, sees who is changing it, and can change the same file at the same time (maintainer's example, 8 Dec 2026, part 4) | **OK** for: the line arrives, the app knows who it is from. How it looks on the screen was not checked. No layout changes (maintainer, 8 Dec 2026) |

Checked: 8 · OK: 8 · Failed: 0 · Unchecked: 0 — **with a trial version of the solution, not with the app.** Nothing of this feature is built.

- The maintainer, 8 Dec 2026: "run the checks please". Check: `docs/plans/checks/working-together-check.js`, trial version: `docs/plans/checks/working-together-proto.js`. Workflow *Plan checks*, name `working-together`, run of 8 Dec 2026 on Windows and Linux: **75 steps each, 75 OK** (run 48037606361).
- What the check does: several sessions (one per PC) on one shared folder on the same machine — "it can be tested with a local copy, just try to edit in 2 sessions" (maintainer, 8 Dec 2026). Everything is tried twice: all sessions on the very same folder (like a network drive), and every PC with its own copy and a stand-in for a sharing tool that carries the files late, in any order and half first, and that makes a conflict copy whenever two PCs changed the same file (like OneDrive or DAV).
- Tried: different files; the same file in different places; a change that arrives late while the other saved three times; a line added in the same spot by both; the same word changed by both; the same single value set by both; two values of one record; a picture replaced by one and by both; Mike types and Anna has the file open; a change made outside the app; both apps closed and started again; a change made while the app was closed; a PC that joins later; an older and a newer app; six runs with 2 to 4 people and 35 to 130 changes in mixed-up order.
- Over all tries: the sharing-tool stand-in never made a conflict copy; no PC ever wrote a file of another PC; no file in a shared folder was written twice; the user was told nothing. For comparison the check does the same with the way the app saves today: there a conflict copy appears and a change is lost — so the check can see both.
- Function 5: with the file, without it, a folder that does not exist yet (it is made), a folder that can't be reached, the program folder copied to another place, `WORKSPACE_DIR`, and the copy step of an update.
- **Found while writing the check, and corrected in the trial version before the run:** when the app compared an old and a new text letter by letter, words of two people got mixed in rare cases (13 of 900 runs with mixed-up order, tried on Linux only). Now it compares lines first, then words, then letters: 900 of 900 runs were clean. The 900 runs are not part of the check; the check holds six of them.

**Not covered by the check:**

- The real app and real sharing tools (a real network drive, DAV, OneDrive).
- Deleting, renaming and moving files and folders.
- Putting old change files together (part 8, step 7).
- A data folder that already has projects and is shared for the first time (part 8, "Chosen by Claude"). Two PCs that both already hold the same pages would each bring them in.
- How Mike's name looks on the screen (no layout change, see part 8), and reading the name from the PC — the trial version was given the names.
- Big projects: how long a look takes with many files and many change files.
- Function 6 for the apps that are out today (up to 1.0.3): they don't know this rule. Such an app would take the shared folder for an empty data folder.

## 4) Description

**The goal, in the maintainer's words (8 Dec 2026):** "The goal is that multiple users can work together" — on the same file, where both changes are updated, or on different files in the same project — "without any notification, without troubleshooting the shared medium."

The maintainer, 8 Dec 2026, after showing the beta to his users (about 45):

- They mentioned the open idea on GitHub (#122) to work together.
- "It would be nice to work together on bigger projects."
- "Just the idea if it is possible to work on the same files or same project at the time."
- Asked whether they mean several people in one project on different files, or typing in the same file together: "actually they mean both".
- How the folder is shared "is not important as this should be variable, so every user can share this over network drive, dav, onedrive or whatever he/she wants".
- "The goal is that multiple users can work together": on the same file, both changes are updated; or on different files in the same project.
- "For me it is very simple: they need to work together, without any notification, without troubleshooting the shared medium."

The maintainer, 8 Dec 2026 (10:30), on how working together feels for the user — the plan until then covered "only the edge case of the goal":

- "Let's say Mike and Anna are making a new game. Mike is currently working on a script, adding a line. Anna sees that Mike is currently changing something and what he changes, and can change too if they want (like Excel on SharePoint)."
- "The example just describes the workflow in a simple example. It doesn't mean that there is any technical means to it, just how the user will experience it." So Excel and SharePoint are an example of the experience, not a technique to copy; how it is built is Claude's job.

The maintainer, 8 Dec 2026, on where the data lies:

- "Currently the user has to store the whole program on a shared drive like OneDrive or something else; the app creates the data folder on the first start. Sharing this way seems odd to me."
- "What about that in a YAML file the user can define a location for the data folder. Default stays as it is, so under the app folder, but if the user changes the path it loads from there."

How Claude understood the goal (told to the maintainer on 8 Dec 2026):

1. Everyone keeps their own app. The project lies in a folder that is shared any way the user likes.
2. Several people work in the same project at the same time. Each sees the others' changes as soon as the sharing has brought them.
3. Two people change the same file: both people's changes end up in the file.
4. Nobody's work is ever overwritten or lost. Where the app can't put two changes together by itself (the same line of a text, a picture), both are kept.
5. The program stays on each person's own PC. Only the data folder is shared: a YAML file names where it is. The file lies next to the program (it can't lie inside the data folder, because it says where that is), so a copy of the program on a new PC works without setting anything on that PC. `WORKSPACE_DIR` keeps working as before.

How it is today (read from the code and the wiki FAQ, not tried):

| What | Today |
|---|---|
| Who runs what | Every person runs the app on their own PC. There is no shared server. |
| How people share | Only through a shared `data` folder (OneDrive, a network drive). The `data` folder is created in the program's folder, so in practice the whole program ends up on the shared drive. |
| Moving the data folder | Possible today: the environment variable `WORKSPACE_DIR` says where the data folder is (wiki *Data and Updates*, one line in a table; the desktop app and the server both read it). It is set in the system settings of each PC, not in a file. One single project can already lie somewhere else (`location:` in its `project.yaml`). |
| Saving | The app does not look whether someone else changed the file in the meantime. The last save wins; the other person's changes are gone without a warning. |
| Seeing changes | The app notices when a file in its `data` folder changes and refreshes the screen. Whether that also happens for changes that arrive over OneDrive or a network drive was never tried. |
| The app's address | The app talks only to its own PC (`127.0.0.1`). Nobody else can connect to it. This is one of the security rules. |
| People | The app does not know who is using it. There are no users and no sign-in. |
| The app's own files | They lie in the data folder: the secrets (`.secrets.json`, locked for the one Windows user who entered them), window and tray settings (`.desktop.json`, `.window.json`), the update state and the list of built-in features (`.workspace.json`). In a shared data folder everyone shares them. |
| Versions | Nothing stops an older and a newer app from working on the same data folder. A newer app updates the built-in features in the data folder. |

## 5) Open points, only about this feature

None.

(Until 8 Dec 2026, 11:30, four points stood here. They were not questions to the maintainer but notes on how Claude builds it. The maintainer: open points are questions he has to answer so that Claude can build; he described the workflow and how it should feel for the user. How it is built is Claude's job (decision 10), so the four points moved to part 8, "Chosen by Claude".)

## 6) Decisions, only about this feature

1. Both are meant: the same project at the same time, and the same file at the same time (maintainer, 8 Dec 2026: "actually they mean both").
2. The three things named in the vote issue #122 — a warning when someone else has the page open, secrets per person, personal settings per person — are **not** what was asked for (maintainer, 8 Dec 2026: "basicly none of that what you mention just the idea if it possible to work on the same files or same project at the time"). Claude put secrets and settings in once more on 8 Dec 2026, as a risk (5) and a function to take it down; the maintainer: "That is misunderstanding of the goal and was never on the plan." Both were taken out the same day. Secrets and settings are not part of this plan.
3. The version is not decided. He wants to see the plan first.
4. How the folder is shared is the user's choice — network drive, DAV, OneDrive or anything else. The app must not depend on one of them (maintainer, 8 Dec 2026).
5. Two people in the same file: both changes are kept (maintainer, 8 Dec 2026: "same file both changes are update").
6. Where the data folder is stands in a YAML file; the default stays: in the program's folder. Not the environment variable alone: "if someone copies the app to a new client he has to not forget to set the environment variable to get it working again, so that is actually bad" — "why we not use the current in-place setting in the YAML file" (maintainer, 8 Dec 2026). So the YAML file sets what `WORKSPACE_DIR` sets today.
7. The risks should be only minor ones, and how big a risk is, he rates himself: 1 major, 2 normal, 3 minor (maintainer, 8 Dec 2026). **A major risk means the feature does not get into any release** (maintainer, 8 Dec 2026). So this plan can't be approved while a risk is rated major; the major risks have to be solved, not described.
8. No notifications: the app does not tell the user that someone else changed something, and does not ask him anything about it. No troubleshooting of the shared medium by the user: late changes and conflict copies of the sharing tool are the app's problem, not his (maintainer, 8 Dec 2026).
9. Risks are to be **avoided** where possible — made impossible, not only handled — and solved together where they can't be avoided, above all the major ones (maintainer, 8 Dec 2026: "i want to avoid the risk if possible or resolve them").
10. What the user experiences is what the maintainer describes; how it is built underneath is Claude's job and is not asked back to him (maintainer, 8 Dec 2026, see his example in part 4).

## 7) Risks

The maintainer, 8 Dec 2026: "let's now get the risks down so it has actually just minor ones; the current ones look scary to me." And later that day: "i want to avoid the risk if possible or resolve them" (decision 9).

Each risk with what avoids it or takes it down — checked with the trial version of the solution (part 3), not with the app. **How big a risk is, the maintainer rates**, never Claude (8 Dec 2026: "i rate them not you") — 1 major, 2 normal, 3 minor.

| # | Risk | Avoided, or what takes it down | Rating by the maintainer (1 major · 2 normal · 3 minor) |
|---|---|---|---|
| 2 | Two people change the same place at the same time (the same spot of a text, a picture) | Can't be avoided without a warning or a lock, and both are ruled out (decision 8). Nothing is lost (part 8, step 3), but the result may need a look. Checked with the trial version (part 3) | **3 minor** (8 Dec 2026, 10:35: "an edge case so also minor"; before: 1 major) |
| 6 | People with different versions of the app on the same data folder | The older app says so and asks for the update (function 6) | **3 minor** |
| 9 | How quickly one person sees the other's change depends on how fast the user's sharing tool is; the app can't make it faster | Nothing takes it down: it comes with "any way of sharing" (decision 4) | **3 minor** (8 Dec 2026, 10:35: "that is true but it is a minor risk") |

**Risks 1, 3 and 4 were taken out on 8 Dec 2026 (10:40) on the maintainer's word: "they are obsolete due to the last change".** They were: 1 — the sharing tool brings a change late and a save overwrites it; 3 — the app does not notice changes that arrive over a shared drive; 4 — the sharing tool makes its own conflict copy when two PCs save in the same seconds. All three were rated major by him before. With the changed solution they can't happen (part 8, steps 1 and 4). The check of 8 Dec 2026 showed it with the trial version (part 3): the sharing-tool stand-in never made a conflict copy, a late change was not overwritten, and every change was found by looking.

Risk 5 (secrets and settings in a shared data folder) was taken out on the maintainer's word (decision 2); the numbers of the other risks stay as they were. Risk 7 (real shared drives can't be checked on GitHub) was taken out too: not a risk — it is tested with a local copy and two sessions (maintainer, 8 Dec 2026). Risk 8 (the look of the app is fixed) was taken out as well: it is a rule for how every feature is built, not a risk of this one; Claude had put it on the list by mistake. Found by Claude on 8 Dec 2026 while going through the risks: risks 6 and 9.

## 8) Detail workflow

**The solution, worked out by Claude on 8 Dec 2026** (the maintainer: "the solution must come from you, not me or the user"), **changed the same day** after his words on avoiding the risks (decision 9) and his example of Mike and Anna (part 4). Checked with a trial version on 8 Dec 2026 (part 3); the plan is Ready 2 Deploy since 8 Dec 2026. What Claude chose in it is listed at the end of this part.

What the user notices: the other person's changes appear in the open file, with that person's name. No message, no question, nothing to set up.

How it works:

1. **No PC ever writes a file that another PC writes.** Every change a person makes is written down by the app as a small change file of its own, in the shared folder. Its name holds the time and the PC, so two PCs can never write the same file. The app only adds such files; it never changes one. *(Avoids risks 1 and 4: nothing can be overwritten, and the sharing tool has no reason to make a conflict copy.)*
2. **Each PC builds the pages on its own disk** from all change files, its own and the ones the sharing tool has brought. Every PC does this by the same fixed rules, so all PCs end up with exactly the same page — no matter in which order or how late the change files arrived. On each PC the pages are normal files, as today.
3. **Two changes in the same place.** Text: both people's words are kept (the app compares lines first, then words, then letters, so a line or a word of one person is never built from pieces of another's). When both change the very same word, both versions stand next to each other — in the check `jump = 4` changed to 6 and to 9 became `jump = 96`. A single value (for example the status of a task): the later one counts, the other stays in its change file. A picture or another file that is not text: both are kept as two files. Always by the same fixed rule, on every PC, without a message. *(Risk 2: nothing is lost.)*
4. **The app looks by itself.** It does not wait for the system to announce a change. It looks into the shared folder again every few seconds. A change by someone else goes into the page on the screen too, also while the user is typing, without taking away what he typed. *(Avoids risk 3.)*
5. **While someone types** — Mike adds a line to the script — the app writes his changes as change files every few seconds, not only when he saves. Anna, who has the same script open, sees his line appear and sees that it is from Mike, as soon as the sharing tool has brought it (risk 9). She can type in the same file at the same time. *(Function 8.)*
6. **Changes made outside the app** (Claude, another editor, the Explorer) happen in the pages on that PC; step 4 notices them and writes them down as change files like any other change.
7. **Old change files** are put together into one file after a time. This file too has a name of its own, by the PC that wrote it.
8. **Each program knows its own name** (a short random name kept with the program, next to the YAML file of function 5), so the change files of two PCs can be told apart.

**Chosen by Claude** (how it is built — not the maintainer's words, not questions to him):

- The shared folder holds only the small change files; the readable pages are built on each PC's own disk. Someone who opens the shared folder in the Explorer sees no pages there.
- The name shown for a person is the name they are signed in with on their PC (Windows: `USERNAME`, Linux: `USER`); the app reads it by itself. The maintainer, 8 Dec 2026: "so basically you read the environment variable and show it, correct?" — yes.
- **No layout change** (maintainer, 8 Dec 2026, 11:32: "there is no layout change in there"). The others' changes appear in the open file itself. The name of the person who is changing the file is shown with a part the screen already has: a small label (`.chip`) in the bar above the editor, next to the file name, where the label with the file's language already stands. No new part, no new layout, so no pictures to score.
- The YAML file of function 5 is called `workspace.yaml` and holds one line `data: <folder>`. When `WORKSPACE_DIR` is set too, it counts.
- When two people replace the same picture at the same time, the second one is kept as `<name> (<person>)`, for example `hero (Anna).png`.
- In the app's engine (`rust/crates/pw-core/src/together.rs`, since 8 Dec 2026) and not in the trial version of the check:
  - A changed word is replaced whole, and an empty line that becomes text is a new line. The trial version still looked at single letters; random runs against the engine showed that this could glue two people's lines together when one of them deleted the line the other was reusing.
  - Deleting: a deleted file is deleted for everyone, and goes into the trash of each PC (`.trash/together/`), not away. If someone else changed the file at the same time, the file stays, with that change. A file made again after a deletion starts new.
  - JSON files (for example `.mcp.json`, written by the app on every PC) are never mixed: the later whole file counts.
  - The same new file made on two PCs independently (the example projects, the same picture) is one file, not two.
  - Not shared: the app's own files at the top of the data folder (secrets, window, update state), each project's trash and local Version Control copy, and personal Claude settings. So secrets and settings stay on each PC — a side effect of how it is built, not a function of this plan (decision 2).
  - A pages folder that was emptied or is new counts as a new PC: everything is built again, nothing is deleted for the others.
- The pages of a shared folder are kept in the user's own local app data on each PC (Windows: `%LOCALAPPDATA%\Workspace\shared\…`), not in the program's folder: so a program folder copied to another PC brings no pages and no PC name with it, and builds its pages from the change files.
- A shared folder that already holds a plain data folder (shared before 1.0.4) is taken over once: its projects become the start, its files are left as they are. From then on the files lying there are no longer what the apps work on.
- A shared folder that can't be reached for a while: the app goes on with the pages on the PC; the changes go over when the folder is back.
- Renaming or moving a file counts as deleting it and making a new one.
- With working together on, what is typed in the editor (Files) is saved by itself every 2 seconds, like in Excel on SharePoint; the Save button still works. Without working together nothing changes: the editor saves only when the user saves.
- The editors of the app tell the server which text they had opened; the server then writes the page so that a change someone else made in the meantime stays (`merged`). A program outside the app (Claude, another editor) that holds a file open for a long time and then saves it can't do that: its save counts as it is.
- An app that is too old for the shared folder shows the notice in the bar where the app also announces a new version, and keeps its changes on the PC until it is updated.
- Still to be worked out by Claude in the build: putting old change files together.

Not needed any more: cleaning away conflict copies of the sharing tool (step 5 of the first solution). With step 1 they don't come up.

What the test had to show (shown with the trial version, part 3) (local copy, two sessions, as the maintainer said; with delays made on purpose): that nothing is ever lost in steps 2 and 3, that all sessions end with the same page, that no file in the shared folder is ever written by two sessions, that a line typed in one session appears in the other with the name (step 5), and that typing is not disturbed in step 4.

**How far the build is** (kept current; the build goes in four parts, each pushed when its tests are green):

| Part | What | State |
|---|---|---|
| 1 | The engine: change files, the pages built from them, text / records / JSON / pictures, deleting, restart, the older-app rule, where the data folder is named | **on `main` since 8 Dec 2026**, with its tests (11 tests, run here on Linux; among them 8 random runs with 2 to 4 people, and 600 more random runs once, all clean). Not connected to the app yet: the app does not use it |
| 2 | The app uses it: reads `workspace.yaml`, keeps the pages on the PC, looks every 2 seconds; taking over a data folder that already has projects | **on `main` since 8 Dec 2026** (`rust/crates/pw-server/src/together.rs`). Test with real app servers, each with its own program folder, on one shared folder (`tests/contract/together.test.js`, 3 tests): a project, a page, changes to the same page by both, a task and a deletion arrive on the other PC; the shared folder holds only change files; a copied program folder finds the same data; an old shared data folder is taken over by two PCs at the same moment without doubling. Run here on Linux; the whole contract test set too (94 tests). Not yet: the message of an app that is too old on the screen (comes with part 3) |
| 3 | The editor: typing is written down by itself, the others' changes appear in the open file, the name in the bar above the file; a save of a page that was open while someone else changed it takes nothing away; the notice of an app that is too old | **on `main` since 8 Dec 2026** (`app/public/editor.js`, `pw-server/src/together.rs`, `merged` in the engine). Tested here with real app servers (`tests/contract/together.test.js`, test 4: the late save, and who is changing a file). The screen test with two apps and the same file open in both (`tests/ui/together.test.js`) can only run on GitHub — its result stands in `docs/HANDOVER.md`. **Known limit:** a record (a task, a device …) saved from a form or dragged on the board while someone else changed the same record in the same seconds: for the values the form shows, the form's ones count. Pages and files in the editors don't have this limit |
| 4 | Documents for users (wiki page, release notes, readme), old change files put together | **The documents are on `main` since 8 Dec 2026:** the wiki page `Working-together` with sidebar, FAQ, Backup and Data-and-Updates in `docs/wiki-next/v1.0.4/`, the release notes, `docs/readme-next/README.md`. **Not built: putting old change files together (step 7 below).** The feature works without it; the shared folder just keeps growing. It is said in the wiki page and the release notes as a known limit |

By the plan rules: the test has run (part 3, 8 Dec 2026) → he approved (Ready 2 Deploy, 8 Dec 2026) → build, when he says so (skill `build-feature`). What the check did not cover (part 3) is worked out by Claude in the build. Only one thing goes back to him: a step that can't be done as planned.
