# Handover — state on 8 Dec 2026 (Berlin)

For any assistant (Claude or another model) that takes over this project. Read **`CLAUDE.md` first**: it holds all
rules and the maintainer's decisions (brought up to date on 8 Dec 2026). Then **[AGENT-GUIDE.md](AGENT-GUIDE.md)** (how to build, what to consider) and
**[LAYOUT-AND-DESIGN.md](LAYOUT-AND-DESIGN.md)** (the fixed look). This file says **where things stand** and **what comes next**.

## The maintainer

- Not a developer. Plain words, short answers, no jargon. Ask only when a decision is really his.
- **Never act without his OK** on anything he did not ask for (labels, posts, releases, deleting, new tools). He notices and minds.
- When he gives steps in an order: do them in that order, nothing added, no extra warnings.
- He decides: bug or hiccup, serious or not, which ideas become features, when a version is closed, how the app looks.
- Functions of a feature come from him. Never plan from your own guess (skill `write-plan`).
- He makes the workflow flowcharts himself (`docs/workflow_*.md`). Don't create or redraw them unless he asks.
- **Don't change the app's layout.** A previous handover ended with another model rebuilding the whole layout — that was not OK.
  New features reuse the existing look (LAYOUT-AND-DESIGN.md).

## First: the transfer checklist

**[TRANSFER-CHECKLIST.md](TRANSFER-CHECKLIST.md)** — what the maintainer still has to do for the switch, and what is not obvious for a new assistant.

## Then: things done without being asked

On 26 Nov 2026 Claude did some things beyond the maintainer's steps. They are listed in
**[NOT-REQUESTED-2026-11-26.md](NOT-REQUESTED-2026-11-26.md)**. Ask him about each point (keep or undo) before other work.
What was forgotten or couldn't be finished — **above all: the new 1.0.1 screens were never tested in the real app, and the Dashboard's Edit doesn't work** — plus release texts on GitHub, screenshots, help in the installed app, is in
**[FORGOTTEN-2026-11-26.md](FORGOTTEN-2026-11-26.md)**.

## CLAUDE.md is current again (8 Dec 2026)

Until 8 Dec 2026 `CLAUDE.md` was not changed after 1.0.1, and this place held a table of its lines that were history.
On 8 Dec 2026 the maintainer allowed updating it ("you are allowed to update claude.md"); the old timeline lines were
replaced by what really happened and the decisions of 1, 7 and 8 Dec were added. **Keep it current from now on** — it
belongs to the documents that every change updates.

**Still valid** for every version from now on: the release rule (complete beta → 5 test days → release, once 5 days later on a
bug), urgent fixes with four numbers, the security gate, the plan rules, the bug/hiccup rules, the vote rules and everything
under "Rules". 1.0.3 is closed (test days until 12 Dec 2026); the next open version is **1.0.4**.

## Where things stand

| What | State |
|---|---|
| Latest release | **v1.0.2** (7 Dec 2026, full release, signed, Windows and Linux): MCPs from YAML files, Higgsfield, Skills from the Skills folder, "Download default" (see its row below). Newer than that are only the betas of 1.0.3 (pre-releases, see their row) |
| Before that | **v1.0.1** (26 Nov 2026): Version Control, ComfyUI, Forgejo, 6 text layouts, Dashboard, Help in the app, LM Studio, MCPs (Blender, Unity, Unreal, Godot, OpenSCAD, FreeCAD), restore built-in features. **v1.0.0** (26 Nov 2026) — first Rust + Tauri release. 0.x (Electron) is deprecated; last 0.x release 0.6.3 |
| How 1.0.1 was released | at the maintainer's request (26 Nov): 1.0 and then 1.0.1 **final, without a beta** and without the 5 test days. The release rules in `CLAUDE.md` were **not** changed — they still apply to the next versions |
| `main` | has everything of 1.0.2 since 1 Dec 2026 (the maintainer asked for the beta; the work was done on the branch `check/mcp-yaml` first and put on `main` when tests and Rust were green there on Windows and Linux) |
| Milestones | All closed on GitHub: *v1.0 (Rust)*, *1.0.1*, *1.0.2* (holds #128, #129, #130), and *1.0.3* … *1.0.5* (empty — no issues were opened for the plans of 1.0.3, see the row "1.0.3") |
| Open bugs | **none** · open security issues: **none** · open pull requests: **none**. The two Dependabot pull requests #126 (`actions/setup-python` 6 → 7 in `plan-checks.yml`) and #127 (`actions/github-script` 7 → 9 in `duplicate-check.yml`) were merged on 2 Dec 2026 at the maintainer's word ("merge both"), after Claude's check (skill `check-pull-request`). They change only these two helper workflows, nothing in the app or in 1.0.2. The duplicate check ran once with the new version (7 Dec, when #131 was opened): success. The ComfyUI plan check has not been started since |
| **1.0.2** (7 Dec 2026) | The maintainer closed the version on 1 Dec 2026 (release planned for 6 Dec after 5 test days). On 4 Dec he asked for the release at once ("i want to push the new release sooner", "yes"). The release commit went to `main` that day (wiki pages, README, statuses), but **the release build failed twice on Linux**: the test of the VS Code tab took the build machine down. Reason: #131 — on Linux the app stopped VS Code with `kill -TERM -<number>`, and the system's `kill` (procps before 4.0.5) reads only the first digit, so a number starting with 1 meant "all programs of the user". That bug was also in 1.0.0 and 1.0.1. Claude stopped and asked; the maintainer saw it on 7 Dec and said go. Fixed on 7 Dec (`stop_args` in `ide.rs`: `kill -s TERM -- -<number>`; the VS Code test now checks that VS Code is really stopped), then the release build ran through: **1.0.2 is out since 7 Dec 2026** (<https://github.com/GFGMNET/Workspace/releases/tag/v1.0.2>, Windows and Linux, signed). Four plans are in the version: MCPs from YAML files (#128), Higgsfield, Skills from the Skills folder (#129), "Download default" (#130). |
| **Beta 0.9.3.1** (1 Dec 2026) | The complete beta of 1.0.2 is out as a pre-release: <https://github.com/GFGMNET/Workspace/releases/tag/v0.9.3.1> (Windows and Linux, signed; built from `main` after tests, Rust, CodeQL and the Rust security check were green). Its notes: `docs/releases/v0.9.3.1.md`. |
| Scheduled task for 6 Dec | The one-time task "Release 1.0.2 (6 Dec, 19:00)" ran on 6 Dec, found the failed build and released nothing. It is used up; no scheduled task is active. |
| Testing of 1.0.2 | The maintainer wrote on 4 Dec 2026 about the beta 0.9.3.1: "all works fine in the beta". Not tested by Claude (it can't open the app): the new screens in the real app window, "Download default" against the real GitHub from the app, Higgsfield with a real account, the Skills folder with the real Claude CLI. The fix for #131 was tried for real on Ubuntu 24.04 (a group of test programs, a bystander program survived) and by the tests on GitHub; it was never tried with a real VS Code on a Linux desktop. |
| MCPs from YAML files (1 Dec 2026) | Plan `docs/plans/MCP-YAML.md`, #128. The new screen text (a card "from the MCP folder") was never seen in the real app. |
| Higgsfield (1 Dec 2026) | Plan `docs/plans/HIGGSFIELD.md` approved: the file `app/starter/mcp/higgsfield.yaml` and the wiki article. Not tried with a real Higgsfield account (MCP rule: no checks). It needs a one-time sign-in in a terminal. |
| MCP documentation for agents (1 Dec 2026) | `docs/AGENT-GUIDE.md` §9: how the MCP folder works and the maintainer's rule for adding an MCP (plan, YAML file, documentation; after his approval done; only two open questions). |
| Skills from the Skills folder (1 Dec 2026) | Plan `docs/plans/SKILLS-FOLDER.md` approved (#129) and built: `data/skills/<name>/SKILL.md`, copied into the project that names it, copied again on a change unless it was changed in the project. No screen changed. No default skills. `docs/AGENT-GUIDE.md` §10 says how it works. |
| "Download default" (1 Dec 2026) | Plan `docs/plans/DOWNLOAD-DEFAULT.md` approved (#130) and built: a button in the MCP tab and in the Skills tab gets the defaults from `app/starter/mcp/` and `app/starter/skills/` of the branch `main` on GitHub. No plan checks (his decision); one normal test with a stand-in for GitHub. Never tried against the real GitHub from the real app. |
| **1.0.3** (closed 7 Dec 2026, in its test days) | The maintainer, 7 Dec 2026: "next will be 1.0.3". One plan is built into it: **Dashboard: the old Overview parts as blocks** (`docs/plans/DASHBOARD-OVERVIEW-BLOCKS.md`, Ready 2 Deploy 7 Dec 2026, built the same day). The old dashboard below the dynamic one is gone from the Overview; Tiles, Coming up, Open tasks and Recently changed are entries in "Add block" and look and work as before (`what: overview`, `show: tiles / upcoming / open / recent`). Its wiki pages wait in `docs/wiki-next/v1.0.3/`, its notes are in `docs/releases/v1.0.3.md`. No GitHub issue was opened for it (the maintainer was asked and did not answer). Tested: the plan check on Windows and Linux (57 steps), the contract tests, and the changed screen in Chrome with the old test server (both menu layouts, light and dark, phone width). Not tested: the real app window, and Save from the real screen against the 1.0 app server. The version was closed the same evening (see the row "Betas of 1.0.3"). The branch `check/dashboard-overview-blocks` held the saving change for the plan check; that change is on `main` now. |
| Meeting of 8 Dec 2026 | The maintainer showed the beta 0.9.4.2 to his users (about 45 in total): "the people like the new beta". Two things came back: the update hiccup (#134) and the wish to work together (#122). |
| **Betas of 1.0.3** (7 Dec 2026) | The maintainer closed 1.0.3 on 7 Dec 2026 for a meeting on 8 Dec ("close the release, build a beta"). **0.9.4.2** is the complete beta (Overview blocks, Folders, .gitignore, Editor, serde_json update): <https://github.com/GFGMNET/Workspace/releases/tag/v0.9.4.2>. **0.9.4.1** is the same without the Editor, built first as a fallback. Both pre-releases, Windows and Linux, signed; notes in `docs/releases/v0.9.4.2.md` and `v0.9.4.1.md`. Numbering 0.9.4.N chosen by Claude as the next in line; he can change it. Test days by the rule in `CLAUDE.md`: 7 to 12 Dec 2026, release on 12 Dec if no bug is reported. **No scheduled task is set for 12 Dec** — the maintainer was asked on 8 Dec and has to say yes first. Checked in the Linux package: the Editor, Monaco and the new Files definition are inside. Not tested: the beta in the real app window. Seen twice on Windows on 7 Dec: `tests/contract/vcs.test.js` fails when its own helper Git server is not reachable yet ("Failed to connect to 127.0.0.1"); a second run passes. No issue opened for it yet (ask the maintainer). |
| **Folders** (7 Dec 2026, in 1.0.3) | Plan `docs/plans/FOLDERS.md`, Ready 2 Deploy and built on 7 Dec 2026. `folder:` under a feature in `project.yaml` names where it saves (it already worked; now tested and described); new: the same for an MCP (`folder:` of its entry under `mcp:`) and for ComfyUI's results; the built-in Files and Scripts use the project's own folder (`folder: .`, `version: 2` — existing projects keep the old ones until "Use the new version"). The Scripts screen was repaired so files open with the root folder; "Save as template" was repaired so chats are never copied when a feature sits on the root folder. Known and accepted by the maintainer: a project with `files: {}` written by hand jumps to the new version at the update (gap in `retarget`, `builtin.rs`, since 1.0.1) — the release notes tell users to move `files/` and `scripts/` themselves. Tested: the plan check on Windows and Linux (50 steps, 49 OK, the accepted one failed), contract tests. Not tested: the real app window. The branch `check/folders` held the changes for the plan check; they are on `main` now. |
| **A .gitignore in every new project** (7 Dec 2026, in 1.0.3) | Plan `docs/plans/GITIGNORE.md` (#124), Ready 2 Deploy and built on 7 Dec 2026: `create_project` and `add_examples` write the file once, unless one is there or the project has `location:`. The FAQ template was wrong (comments behind the names) and was corrected in the wiki on 7 Dec 2026. Tested: the plan check on Windows and Linux (18 steps) and the contract tests. |
| **Editor** (7 Dec 2026, in 1.0.3) | Plan `docs/plans/EDITOR.md`. The VS Code tab sometimes stayed black; the maintainer chose Monaco (the editor part of VS Code) and approved the layout from pictures: a switch **Project / Files** on the project page, Files = file list + editor, a maximize button, two files side by side. He said on 7 Dec 2026 "if no checks break for the editor it will be ready2deploy"; the check passed (45 steps, Windows + Linux, Chromium + WebKit) after mistakes in the check itself were corrected. Built the same day: Monaco 0.52.2 is in `app/public/vendor/monaco/vs` (13 MB, brought by the workflow "Update bundled libraries", input `monaco`); `app/public/editor.js`; the VS Code tab and the buttons "Open in VS Code" are gone from the screens. **Still open (part 8, step 3 of the plan):** the VS Code part inside the program (`ide.rs`, `/api/ide…`, `/api/fs/vscode`, `ide:` in settings.yaml, `services.test.js`, `ide-check.yml`, the plan checks `vscode`) is unused but still there — take it out in a step of its own. Tested: the plan check, and `tests/ui/editor.test.js` (the real app page with the real Monaco: here in Chrome, on GitHub in Chromium and WebKit on Windows and Linux). Not tested: the real app window (WebView2 / WebKitGTK). Why 0.52.2: it is the version the check ran with; newer versions were not tried (the weekly library check will say that a newer one exists). |
| Electron leftovers (7 Dec 2026) | The maintainer asked to remove all old Electron parts where feasible. Removed: the Electron step of the workflow "VS Code tab check" (`ide-check.yml`), the code of the old Node test server that only ran inside Electron (`app/server.js`, `app/lib/updater.js`, `secrets.js`, `chat.js`, and its part in `app/test/smoke.js`), and comments that named Electron. Left on purpose: the Rust app still takes over secrets that the old 0.x app protected (`electron_key` in `rust/crates/pw-core/src/secrets.rs`) — removing it would lock the secrets of users who come from 0.x; and the documents that name Electron as history (README, wiki *Moving to 1.0*, DESIGN, REQUIREMENTS, MIGRATION-RUST, old release notes, CLAUDE.md). |
| Open issues (8 Dec 2026) | #134 (**hiccup**, opened 8 Dec 2026 at the maintainer's word, label set as he said: after "Update now" black windows and a wait of about 10 minutes, seen from 1.0.1 to 1.0.2. The cause is not known. He has it looked into elsewhere — don't start on it unless he asks) · #122 (vote idea: working together in a shared folder; people in his meeting of 8 Dec asked whether working on the same project at the same time is possible — being talked through with him, no plan yet) · #132 (opened by the Rust security check on 7 Dec; the finding was fixed that day with serde_json 1.0.157 and the check is green again — the issue is still open, closing it is the maintainer's word) · #133 (opened by the library check on 7 Dec: Mermaid 12.3.0 → 12.4.1 is available; nothing done yet). Closed by the maintainer on 7 Dec 2026: #62 (VS Code tab layout — the tab is replaced by the Editor), #118 (skills from the internet, not planned), #124 (.gitignore, built) |
| Plans | Released: everything up to 1.0.2. Built for 1.0.3, not released: DASHBOARD-OVERVIEW-BLOCKS, FOLDERS, GITIGNORE, EDITOR (one step open, see its row). **One draft waits for the maintainer's answers:** `docs/plans/WORKING-TOGETHER.md` (8 Dec 2026, from #122 and his meeting; 8 functions (the seventh, his words: no notification and no troubleshooting of the shared medium by the user; the eighth, from his example of Mike and Anna on 8 Dec: a person who has a file open sees the others' changes appear while they work, sees who it is, and can change the file too — an example of what the user experiences, not of a technique; a major risk means the feature gets into no release, and he wants risks **avoided** where possible, not only handled; the solution has to come from Claude (his words) and was changed on 8 Dec in part 8 of the plan: no PC ever writes a file another PC writes — each writes only its own small change files into the shared folder, the pages are built on each PC's own disk by fixed rules — which makes risks 1, 3 and 4 impossible on paper; he had them taken out of the list as obsolete (8 Dec, 10:40), so no risk is rated major any more; risk 2 (the same place at the same time) and the new risk 9 (speed depends on the sharing tool) he rated minor; three open points in part 5 come from this solution — not checked, the test waits for his word; the sixth — an older app warns on a data folder of a newer one — was added by Claude to take a risk down and stays only if he agrees; secrets and settings per person are **not** part of the plan: he called that a misunderstanding of the goal; the fifth: a YAML file with the program says where the data folder is — it sets what `WORKSPACE_DIR` sets today, so a copied program needs no setting on the new PC), nothing checked, three open points (part 5), the risks are rated by the maintainer himself, one by one in the chat (1 major, 2 normal, 3 minor), checks not started — they wait for his word; version not decided; sharing is any folder the user chooses, both changes to the same file are kept). No issue was opened for it — #122 is the idea's issue |
| Wiki | `docs/wiki/` is current for 1.0.2. **21 pages for 1.0.3 wait in `docs/wiki-next/v1.0.3/`** (new: `Editor`); `docs/wiki-next/README.md` says what to do with them at the release (move them in, delete `docs/wiki/VS-Code-and-Explorer.md`) |
| README | `README.md` is the one of 1.0.2. `docs/readme-next/README.md` is prepared for 1.0.3; the release copies it over `README.md` |

## What comes next

**1.0.3 is closed and in its test days** (complete beta 0.9.4.2 of 7 Dec 2026; by the rule in `CLAUDE.md` the release is on
12 Dec 2026 if no bug is reported, once 5 days later if one is). The release needs his OK (skill `release`, security gate first).
One step of the Editor plan is still open (the unused VS Code part inside the program, see the row "Editor") — ask him
whether it goes into 1.0.3 or later. The next open version for new requests is **1.0.4**. When the maintainer asks for something:

1. **A new feature or an upgrade** → skill `write-plan` (functions from him, open points as questions, checks) → he approves
   (*Ready 2 Deploy*) → skill `build-feature` → it goes into the open version (1.0.4) until he says "close 1.0.4"
   → complete beta → 5 test days → release (rules in `CLAUDE.md`; skill `release`).
2. **A bug** (he sets the label `bug`) → fix it in the next version; a serious one or a security hole → urgent fix version
   with four numbers (1.0.1.1) as soon as possible.
3. **A pull request from someone else** → skill `check-pull-request`; only he merges.
4. **Ideas from others** → remind him of the vote workflow (he creates the vote issue, closes theirs with a link).

Ideas already looked at and set aside (don't offer again unless he asks): see `CLAUDE.md` (OpenGame, skills from the internet,
feature-request tools, signing options).

## Scheduled tasks

None (8 Dec 2026: none is set for the 1.0.3 release on 12 Dec either — the maintainer was asked and has not answered). All earlier scheduled tasks were switched off on 25 Nov 2026. If a complete beta of a version goes out, the rule in
`CLAUDE.md` says to set a one-time task for test day 5 — only with a scheduler you actually have; otherwise tell him the date.

## Working environment (check what applies to you)

- GitHub: REST through `gh api` only. GraphQL is blocked. Releases are created by workflows, not by hand.
- Rust can't be built locally (crates.io is unreachable). Push to `main` and let `rust.yml` build and test on GitHub. Logs: `gh api …/jobs/<id>/logs`.
- Node `fetch` behind the proxy needs `NODE_USE_ENV_PROXY=1`.
- Before committing: `npm test`. Contract tests: `npm run test:contract`. YAML: `npm run test:yaml`.
- Commit messages end with the attribution lines your own tool asks for. Fixes say `Closes #n`.

## Automatic things on GitHub (so you don't wonder)

- **Publish wiki** (`wiki.yml`) runs on every push, daily, and when an issue labelled vote/bug/hiccup/security changes. It fills the lists on the wiki pages
  (`tools/vote-counts.js`, `tools/issue-list.js`). The copies in `docs/` keep a placeholder row on purpose.
- **Duplicate check** (`duplicate-check.yml`) runs on new ideas (label `idea`) and bugs (label `bug`). It comments similar issues and adds `possible-duplicate`.
- **Rust security check** runs weekly. On a finding it opens an issue with the label `security-check`. The real problem then gets its own `security` issue.
- Form **New idea** (`.github/ISSUE_TEMPLATE/new-idea.yml`) adds the label `idea`.
- **Bundled libraries** (`security.yml`) checks everything in `tools/vendor.json`: Mermaid, highlight.js, the YAML library of the old test server, and Monaco (since 1.0.3). It opened #133 (Mermaid) on 7 Dec 2026.

## Open questions / waiting for the maintainer

- Vote idea waiting for votes: #122 (working together in a shared folder). #118 was closed as not planned and #124 was built (both 7 Dec 2026).
- Asked on 8 Dec 2026, no answer yet: a scheduled task for the 1.0.3 release on 12 Dec; an issue for the Windows test that sometimes fails (`tests/contract/vcs.test.js`); whether the beta numbering 0.9.4.N is fine; when the unused VS Code part comes out of the program.
- **Decided by the maintainer on 8 Dec 2026:** **documentation is always updated, with every change, without him asking** — all documents the change touches, for users and for assistants (AGENT-GUIDE §5, skill `build-feature`). He had to ask twice at the 1.0.3 beta and finds it annoying to ask at all. Every release also ends with a pass over every document (step 3 of the skill `release`). A beta is only something to test that he asks for in the chat.
- **Stopped by the maintainer on 8 Dec 2026, 10:09 — unsolved:** the plan `docs/plans/WORKING-TOGETHER.md`. He sees an old version of the document (the state of 09:37, when Claude had written its own ratings next to the risks) on 10 clients when he opens it his usual way; with the direct link to the file on `main` he sees the new one. GitHub's own answers (latest change of the file, test runs on it) show the new version, and no other branch holds the file. The document was removed and created new at 10:05 on his word; that did not change what he sees. Claude did not find out which way of opening shows the old copy; he called Claude's guess (the app's Version Control tab) "totally wrong" and stopped the work. **His trust is at zero over this. Don't argue it again — first find out, with him, where the old copy comes from.** The plan itself: see the row "Plans" above. **Taken up again on 8 Dec 2026, 10:25:** he gave a new assistant session the direct link to the file on `main` and went on with the risks there; the plan was changed at 10:35 (function 8, the changed solution, his new ratings). Where his old copy came from was not looked into in that session and is still not known.
- There is **no devlog file** in the repository. The maintainer named one on 8 Dec 2026 ("devlog, handover, agent"); he was told that none exists. Don't create one unless he asks.
- The idea channel in the app: paused for review (see `CLAUDE.md`). Don't suggest new tools.
- His workflow charts: `docs/workflow_issue.md`, `docs/workflow_bug.md`, `docs/workflow_hiccup.md`, `docs/workflow_secruity.md` (his; leave them).
