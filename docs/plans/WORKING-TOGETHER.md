# Plan: Working together on the same project

**Draft** (8 Dec 2026) — not approved, nothing checked, nothing built. **Four risks are rated major by the maintainer: as long as they are, this feature goes into no release.** Comes from the vote idea #122 and the maintainer's meeting of 8 Dec 2026.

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

Checked: 0 · OK: 0 · Failed: 0 · Unchecked: 7

- No check is written and none was started. It starts when the maintainer says so.
- The check will be: two apps on one shared folder on the same test machine (Windows and Linux) — different files; the same file with changes in different places; the same file with changes in the same place; a file that is not text.
- For function 5: the app starts with a data folder named in the YAML file, without the file, and with a folder that does not exist; the program folder copied to another place still finds the same data folder; the file is still there after an update.
- For function 6: an older and a newer app on one data folder.
- Real network drives, DAV or OneDrive are not needed for the check: "it can be tested with a local copy, just try to edit in 2 sessions" (maintainer, 8 Dec 2026).

## 4) Description

The maintainer, 8 Dec 2026, after showing the beta to his users (about 45):

- They mentioned the open idea on GitHub (#122) to work together.
- "It would be nice to work together on bigger projects."
- "Just the idea if it is possible to work on the same files or same project at the time."
- Asked whether they mean several people in one project on different files, or typing in the same file together: "actually they mean both".
- How the folder is shared "is not important as this should be variable, so every user can share this over network drive, dav, onedrive or whatever he/she wants".
- "The goal is that multiple users can work together": on the same file, both changes are updated; or on different files in the same project.
- "For me it is very simple: they need to work together, without any notification, without troubleshooting the shared medium."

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

## 6) Decisions, only about this feature

1. Both are meant: the same project at the same time, and the same file at the same time (maintainer, 8 Dec 2026: "actually they mean both").
2. The three things named in the vote issue #122 — a warning when someone else has the page open, secrets per person, personal settings per person — are **not** what was asked for (maintainer, 8 Dec 2026: "basicly none of that what you mention just the idea if it possible to work on the same files or same project at the time"). Claude put secrets and settings in once more on 8 Dec 2026, as a risk (5) and a function to take it down; the maintainer: "That is misunderstanding of the goal and was never on the plan." Both were taken out the same day. Secrets and settings are not part of this plan.
3. The version is not decided. He wants to see the plan first.
4. How the folder is shared is the user's choice — network drive, DAV, OneDrive or anything else. The app must not depend on one of them (maintainer, 8 Dec 2026).
5. Two people in the same file: both changes are kept (maintainer, 8 Dec 2026: "same file both changes are update").
6. Where the data folder is stands in a YAML file; the default stays: in the program's folder. Not the environment variable alone: "if someone copies the app to a new client he has to not forget to set the environment variable to get it working again, so that is actually bad" — "why we not use the current in-place setting in the YAML file" (maintainer, 8 Dec 2026). So the YAML file sets what `WORKSPACE_DIR` sets today.
7. The risks should be only minor ones, and how big a risk is, he rates himself: 1 major, 2 normal, 3 minor (maintainer, 8 Dec 2026). **A major risk means the feature does not get into any release** (maintainer, 8 Dec 2026). So this plan can't be approved while a risk is rated major; the major risks have to be solved, not described.
8. No notifications: the app does not tell the user that someone else changed something, and does not ask him anything about it. No troubleshooting of the shared medium by the user: late changes and conflict copies of the sharing tool are the app's problem, not his (maintainer, 8 Dec 2026).

## 7) Risks

The maintainer, 8 Dec 2026: "let's now get the risks down so it has actually just minor ones; the current ones look scary to me."

Each risk with what takes it down — expected, proven only when the check has run. **How big a risk is, the maintainer rates**; the last column is empty until he has (8 Dec 2026: "i rate them not you") — 1 major, 2 normal, 3 minor.

| # | Risk | What takes it down | Rating by the maintainer (1 major · 2 normal · 3 minor) |
|---|---|---|---|
| 1 | The sharing tool brings a change late, and a save overwrites it | **Idea of Claude, not checked, not decided:** two PCs never write the same file. Each PC writes its changes into its own small file; the app puts them together silently when it shows the page. Then a late sharing tool can't overwrite anything and has nothing to make a conflict copy of. What this means for the rule "everything is a normal file" has to come out of the check | **1 major** |
| 2 | Two changes can't be put together (the same line, a picture) | Both are kept, silently (function 4, decision 8). How that looks in a text and for a picture has to come out of the check | **1 major** |
| 3 | The app does not notice changes that arrive over a shared drive | The app does not rely on being told: it looks at the file when it is opened and when it is saved | **1 major** |
| 4 | The sharing tool makes its own conflict copy when two PCs save in the same seconds | **Idea of Claude, not checked, not decided:** two PCs never write the same file. Each PC writes its changes into its own small file; the app puts them together silently when it shows the page. Then a late sharing tool can't overwrite anything and has nothing to make a conflict copy of. What this means for the rule "everything is a normal file" has to come out of the check | **1 major** |
| 6 | People with different versions of the app on the same data folder | The older app says so and asks for the update (function 6) | **3 minor** |

Risk 5 (secrets and settings in a shared data folder) was taken out on the maintainer's word (decision 2); the numbers of the other risks stay as they were. Risk 7 (real shared drives can't be checked on GitHub) was taken out too: not a risk — it is tested with a local copy and two sessions (maintainer, 8 Dec 2026). Risk 8 (the look of the app is fixed) was taken out as well: it is a rule for how every feature is built, not a risk of this one; Claude had put it on the list by mistake. Found by Claude on 8 Dec 2026 while going through the risks: risk 6.

## 8) Detail workflow

Not written yet. It is written after the checks, because they show how it can be built.

By the plan rules: checks, when the maintainer says so → results into part 3 → the steps are written here → he approves (Ready 2 Deploy) → build.
