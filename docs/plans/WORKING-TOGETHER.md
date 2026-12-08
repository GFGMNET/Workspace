# Plan: Working together on the same project

**Draft** (8 Dec 2026) — not approved, nothing checked, nothing built. **Three risks (1, 3 and 4) still carry the maintainer's rating "major" from before the solution was changed on 8 Dec 2026; he has not rated them again. As long as a risk is rated major, this feature goes into no release.** Comes from the vote idea #122 and the maintainer's meeting of 8 Dec 2026.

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
| 4 | Nothing is ever lost: where the app can't put two changes together by itself, both are kept | **not checked yet** |
| 5 | A YAML file that lies with the program says where the data folder is. It travels with the program when someone copies it to another PC. Without it the data folder stays in the program's folder. Inside the program it uses what is already there for `WORKSPACE_DIR` | **not checked yet** |
| 6 | An older app that opens a data folder already used by a newer app says so and asks for the update, instead of working on it — *added by Claude on 8 Dec 2026 to take a risk down (part 7), not the maintainer's words* | **not checked yet** |
| 7 | Working together needs no notification and no troubleshooting of the shared medium by the user: it just works | **not checked yet** |
| 8 | A person who has a file open sees the changes of the others appear in it while they work, sees who is changing it, and can change the same file at the same time (maintainer's example, 8 Dec 2026, part 4) | **not checked yet** |

Checked: 0 · OK: 0 · Failed: 0 · Unchecked: 8

- No check is written and none was started. It starts when the maintainer says so.
- The check will be: two apps on one shared folder on the same test machine (Windows and Linux) — different files; the same file with changes in different places; the same file with changes in the same place; a file that is not text.
- For function 5: the app starts with a data folder named in the YAML file, without the file, and with a folder that does not exist; the program folder copied to another place still finds the same data folder; the file is still there after an update.
- For function 6: an older and a newer app on one data folder.
- For function 8: two sessions have the same file open; a line typed in one appears in the other without a save by hand and without a reload, with the name of the one who typed it; typing in both at the same time keeps both.
- Real network drives, DAV or OneDrive are not needed for the check: "it can be tested with a local copy, just try to edit in 2 sessions" (maintainer, 8 Dec 2026).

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

All three come from the changed solution in part 8 (Claude, 8 Dec 2026). They are not the maintainer's words.

1. **What lies in the shared folder.** To make risks 1 and 4 impossible, the shared folder holds only the small change files; the readable pages are built on each PC's own disk. Someone who opens the shared folder in the Explorer sees no pages there. Told to the maintainer on 8 Dec 2026 as "Way A"; he did not choose between the ways and said how it works is Claude's job. The YAML file of function 5 then names the shared folder.
2. **How Anna sees that it is Mike.** The app knows no users today. Which name is shown (Claude's suggestion: the name the person is signed in with on the PC) and how it looks on the screen is the maintainer's decision; a new part of a screen goes by his rule of three layouts as pictures.
3. **A data folder that already has projects** and is shared for the first time: how its pages become change files is not worked out yet.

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

Each risk with what avoids it or takes it down — expected, proven only when the check has run. **How big a risk is, the maintainer rates**, never Claude (8 Dec 2026: "i rate them not you") — 1 major, 2 normal, 3 minor.

| # | Risk | Avoided, or what takes it down | Rating by the maintainer (1 major · 2 normal · 3 minor) |
|---|---|---|---|
| 1 | The sharing tool brings a change late, and a save overwrites it | **Avoided by the changed solution** (part 8, step 1): no PC ever writes a file that another PC writes, so there is nothing to overwrite. Not checked | **1 major** — rated before the solution was changed; not rated again yet |
| 2 | Two people change the same place at the same time (the same spot of a text, a picture) | Can't be avoided without a warning or a lock, and both are ruled out (decision 8). Nothing is lost (part 8, step 3), but the result may need a look. Not checked | **3 minor** (8 Dec 2026, 10:35: "an edge case so also minor"; before: 1 major) |
| 3 | The app does not notice changes that arrive over a shared drive | **Avoided by the solution** (part 8, step 4): the app does not wait for the system, it looks itself. Not checked | **1 major** — rated before the solution was changed; not rated again yet |
| 4 | The sharing tool makes its own conflict copy when two PCs save in the same seconds | **Avoided by the changed solution** (part 8, step 1): a sharing tool makes a conflict copy only when two PCs write the same file, and that does not happen any more. Not checked | **1 major** — rated before the solution was changed; not rated again yet |
| 6 | People with different versions of the app on the same data folder | The older app says so and asks for the update (function 6) | **3 minor** |
| 9 | How quickly one person sees the other's change depends on how fast the user's sharing tool is; the app can't make it faster | Nothing takes it down: it comes with "any way of sharing" (decision 4) | **3 minor** (8 Dec 2026, 10:35: "that is true but it is a minor risk") |

Risk 5 (secrets and settings in a shared data folder) was taken out on the maintainer's word (decision 2); the numbers of the other risks stay as they were. Risk 7 (real shared drives can't be checked on GitHub) was taken out too: not a risk — it is tested with a local copy and two sessions (maintainer, 8 Dec 2026). Risk 8 (the look of the app is fixed) was taken out as well: it is a rule for how every feature is built, not a risk of this one; Claude had put it on the list by mistake. Found by Claude on 8 Dec 2026 while going through the risks: risks 6 and 9.

## 8) Detail workflow

**The solution, worked out by Claude on 8 Dec 2026** (the maintainer: "the solution must come from you, not me or the user"), **changed the same day** after his words on avoiding the risks (decision 9) and his example of Mike and Anna (part 4). Not checked, not approved. What in it is not his words stands in part 5.

What the user notices: the other person's changes appear in the open file, with that person's name. No message, no question, nothing to set up.

How it works:

1. **No PC ever writes a file that another PC writes.** Every change a person makes is written down by the app as a small change file of its own, in the shared folder. Its name holds the time and the PC, so two PCs can never write the same file. The app only adds such files; it never changes one. *(Avoids risks 1 and 4: nothing can be overwritten, and the sharing tool has no reason to make a conflict copy.)*
2. **Each PC builds the pages on its own disk** from all change files, its own and the ones the sharing tool has brought. Every PC does this by the same fixed rules, so all PCs end up with exactly the same page — no matter in which order or how late the change files arrived. On each PC the pages are normal files, as today (open point 1).
3. **Two changes in the same place.** Text: both people's words are kept. A single value (for example the status of a task): the later one counts, the other stays in its change file. A picture or another file that is not text: both are kept as two files. Always by the same fixed rule, on every PC, without a message. *(Risk 2: nothing is lost.)*
4. **The app looks by itself.** It does not wait for the system to announce a change. It looks into the shared folder again every few seconds. A change by someone else goes into the page on the screen too, also while the user is typing, without taking away what he typed. *(Avoids risk 3.)*
5. **While someone types** — Mike adds a line to the script — the app writes his changes as change files every few seconds, not only when he saves. Anna, who has the same script open, sees his line appear and sees that it is from Mike (open point 2), as soon as the sharing tool has brought it (risk 9). She can type in the same file at the same time. *(Function 8.)*
6. **Changes made outside the app** (Claude, another editor, the Explorer) happen in the pages on that PC; step 4 notices them and writes them down as change files like any other change.
7. **Old change files** are put together into one file after a time. This file too has a name of its own, by the PC that wrote it.
8. **Each program knows its own name** (a short random name kept with the program, next to the YAML file of function 5), so the change files of two PCs can be told apart.

Not needed any more: cleaning away conflict copies of the sharing tool (step 5 of the first solution). With step 1 they don't come up.

What has to be shown by the test before this counts (local copy, two sessions, as the maintainer said; with delays made on purpose): that nothing is ever lost in steps 2 and 3, that all sessions end with the same page, that no file in the shared folder is ever written by two sessions, that a line typed in one session appears in the other with the name (step 5), and that typing is not disturbed in step 4.

By the plan rules: the open points (part 5) → the test, when the maintainer says so → results into part 3 → he rates the risks again → he approves (Ready 2 Deploy) → build.
