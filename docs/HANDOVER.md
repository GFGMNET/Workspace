# Handover — state on 14 Dec 2026 (Berlin)

For any assistant (Claude or another model) that takes over this project. Read **`CLAUDE.md` first**: it holds all
rules and the maintainer's decisions (brought up to date on 14 Dec 2026). Then **[AGENT-GUIDE.md](AGENT-GUIDE.md)** (how to build, what to consider) and
**[LAYOUT-AND-DESIGN.md](LAYOUT-AND-DESIGN.md)** (the fixed look). This file says **where things stand** and **what comes next**.

## Start here (14 Dec 2026)

Everything is on `main` on GitHub; nothing is left only in Claude's environment. `main` is clean, no pull request is open,
no release build is running, **no scheduled task exists**, tests and security checks were green for release 1.0.4.2.

**Plans:** `docs/plans/` holds only open plans; every released or replaced plan is in `docs/plans/done/`
(his word: "so it is clear what is open"). Open now (16 Dec 2026): **RUST-COMPLETE** (check running), **SKILL-CATALOG**,
**JUNK-CLEANUP** — drafts, built in this order. REPO-STRUCTURE was released in 1.0.4.2 (16 Dec 2026, fast track).
**Lesson (16 Dec 2026):** Claude pushed REPO-STRUCTURE to `main` with no version open — that broke "Download default" in
every installed app (they read the old starter folder on `main`) until 1.0.4.2 was out. Ready 2 Deploy builds **into the open
version**: with no version open, nothing goes to `main`. A change on `main` reaches installed apps at once where they read
`main` directly (Download default). Two done plans still name a step that is not done:
EDITOR (the unused VS Code part inside the program) and WORKING-TOGETHER (putting old change files together).

**What is waiting, in the order it will come up:**

| What | State | Waiting for |
|---|---|---|
| **Latest release** | **1.0.4.2** (16 Dec 2026, fast track): clean repository structure (plan `docs/plans/done/REPO-STRUCTURE.md`); "Download default" reads `default/`. No version is open or planned. | — |
| **Any LLM** (`docs/plans/done/ANY-LLM.md`, #137) | **Released in 1.0.4.1**, all six functions (11 Dec 2026): any LLM by url, model and token (secret `llm_token`); skills and MCPs for every LLM (`mcp_client.rs`: stdio, http, sse); the app's own MCP login (`mcp_login.rs`, OAuth with PKCE, secret `mcp-login.<name>`, #138); pictures from MCP tools to the LLM; `for_llm:`; skills in `skills/` with a copy in `.claude/skills/` for Claude CLI. Wiki: `LLM.md` replaced `Claude.md`; release notes `docs/releases/v1.0.4.1.md`. Not tried: a real Higgsfield login, Blender pictures, a real LLM in the app window. | released in 1.0.4.1 |
| Issue #135 | the app's window has no Content-Security-Policy (found 9 Dec; an extra lock, not a known hole) | his word; not planned |
| Issue #133 | Mermaid 12.3.0 → 12.4.1 (opened by the workflow on 7 Dec) | not asked for yet; the way: Actions *Update bundled libraries* (`update-vendor.yml`) |
| Issue #132 | "Rust security check found a problem (2026-12-07)" — the check is green again since 8 Dec (serde_json update in 1.0.3) | still open; ask him whether to close it |

**His rules for every technical task** (they were set in his Claude settings, not in the repository, until today — now also
in `CLAUDE.md`): restate the goal as a short list and wait for his "yes" before building; build exactly what he asked for,
alternatives only if he asks; look up every name, version, command and option you are not sure of; with every result say
what you tested yourself, what you only looked up, and what is a guess — and if you could not test it, say so in the first
sentence; never write "fixed" or "works" unless you ran it; a yes/no question is answered with yes or no first.

**What went wrong most often with Claude, so you can skip it:** answers too long; asking him things that are the
assistant's job (how to build, in which order, how to test); listing the assistant's own work or the nature of an outside
service as a "risk"; giving an opinion again after he had decided; status reports that hid what was not done; and not
updating this file without being reminded.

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
bug), urgent fixes with four numbers, **closed versions and fast track (new, 8 Dec 2026 — see `CLAUDE.md`)**, the security gate, the plan rules, the bug/hiccup rules, the vote rules and everything
under "Rules". 1.0.3 and 1.0.4 are out (both 8 Dec 2026, fast track), 1.0.4.1 on 14 Dec 2026 (fast track, Any LLM), 1.0.4.2 on 16 Dec 2026 (fast track, clean repository structure); **no version is open or planned** — the next one, 1.0.5, opens when he asks for a feature for it.

## Where things stand

| What | State |
|---|---|
| Latest release | **v1.0.4.2** (16 Dec 2026, fast track: clean repository structure). Before it: **v1.0.4.1** (14 Dec 2026, fast track: Any LLM). Before that: **v1.0.4** (8 Dec 2026, 18:46, full release, signed, Windows and Linux; **closed and released by fast track the day it was built**, at the maintainer's word at 18:18: "close the release and fast track for this as well, if possible today and asap"): Working together, the update fix (#134), no folder for the Ticket system. <https://github.com/GFGMNET/Workspace/releases/tag/v1.0.4>. He got the changes in short and the risks before the build (the fast-track rule), among them: Working together was never tried in the real app window nor on a real network drive or OneDrive; old change files are not tidied up; the update fix was tried with the real helper on a Windows machine on GitHub, not in the real app. Before the build: tests green on Windows and Linux (the Linux screen-test job hung while downloading its browsers and passed when run again), Rust security check and CodeQL green, no open bug. The update **to** 1.0.4 still shows the black windows (old helper); the first update **from** 1.0.4 is the first real use of the new helper — if it fails there, that update has to be installed by hand. |
| Before that | **v1.0.3** (8 Dec 2026, about 12:03, full release, signed, Windows and Linux; **by fast track** at the maintainer's word — "lets try it out fast track for 1.0.3", "date: today, time: asap" — on day 2 of its test days): Editor, Folders, Overview blocks, .gitignore, serde_json. <https://github.com/GFGMNET/Workspace/releases/tag/v1.0.3>. Before the build: Rust security check and CodeQL green, no open bug or security issue, no program code changed since the last green Rust build (7 Dec). **The screen test of the Editor failed twice on the first try on Windows in WebKit** (8 Dec, two runs in a row: after going back to Project and again to Files the second file did not appear within 30 seconds) and passed both times when run again; Chromium on Windows and WebKit on Linux passed every time. No program change lies between the green runs before and these two. Not looked into further; no issue opened (ask him). Not tested by Claude, as always: the real app window. |
| Before that | **v1.0.2** (7 Dec 2026, full release, signed, Windows and Linux): MCPs from YAML files, Higgsfield, Skills from the Skills folder, "Download default" (see its row below). Newer than that are only the betas of 1.0.3 (pre-releases, see their row) |
| Before that | **v1.0.1** (26 Nov 2026): Version Control, ComfyUI, Forgejo, 6 text layouts, Dashboard, Help in the app, LM Studio, MCPs (Blender, Unity, Unreal, Godot, OpenSCAD, FreeCAD), restore built-in features. **v1.0.0** (26 Nov 2026) — first Rust + Tauri release. 0.x (Electron) is deprecated; last 0.x release 0.6.3 |
| How 1.0.1 was released | at the maintainer's request (26 Nov): 1.0 and then 1.0.1 **final, without a beta** and without the 5 test days. The release rules in `CLAUDE.md` were **not** changed — they still apply to the next versions |
| `main` | the state of release 1.0.4.1 (14 Dec 2026); work goes to `main` only, no new branches (11 Dec 2026) |
| Milestones | All closed on GitHub: *v1.0 (Rust)*, *1.0.1*, *1.0.2* (holds #128, #129, #130), and *1.0.3* … *1.0.5* (empty — no issues were opened for the plans of 1.0.3, see the row "1.0.3"). 1.0.4.1 had no milestone (issues #137, #138, closed) |
| Open bugs | **none** · open security issues: **none** · open pull requests: **none**. The two Dependabot pull requests #126 (`actions/setup-python` 6 → 7 in `plan-checks.yml`) and #127 (`actions/github-script` 7 → 9 in `duplicate-check.yml`) were merged on 2 Dec 2026 at the maintainer's word ("merge both"), after Claude's check (skill `check-pull-request`). They change only these two helper workflows, nothing in the app or in 1.0.2. The duplicate check ran once with the new version (7 Dec, when #131 was opened): success. The ComfyUI plan check has not been started since |
| **1.0.2** (7 Dec 2026) | The maintainer closed the version on 1 Dec 2026 (release planned for 6 Dec after 5 test days). On 4 Dec he asked for the release at once ("i want to push the new release sooner", "yes"). The release commit went to `main` that day (wiki pages, README, statuses), but **the release build failed twice on Linux**: the test of the VS Code tab took the build machine down. Reason: #131 — on Linux the app stopped VS Code with `kill -TERM -<number>`, and the system's `kill` (procps before 4.0.5) reads only the first digit, so a number starting with 1 meant "all programs of the user". That bug was also in 1.0.0 and 1.0.1. Claude stopped and asked; the maintainer saw it on 7 Dec and said go. Fixed on 7 Dec (`stop_args` in `ide.rs`: `kill -s TERM -- -<number>`; the VS Code test now checks that VS Code is really stopped), then the release build ran through: **1.0.2 is out since 7 Dec 2026** (<https://github.com/GFGMNET/Workspace/releases/tag/v1.0.2>, Windows and Linux, signed). Four plans are in the version: MCPs from YAML files (#128), Higgsfield, Skills from the Skills folder (#129), "Download default" (#130). |
| **Beta 0.9.3.1** (1 Dec 2026) | The complete beta of 1.0.2 is out as a pre-release: <https://github.com/GFGMNET/Workspace/releases/tag/v0.9.3.1> (Windows and Linux, signed; built from `main` after tests, Rust, CodeQL and the Rust security check were green). Its notes: `docs/releases/v0.9.3.1.md`. |
| Open issues (9 Dec 2026) | #132 (security-check, stale), #133 (Mermaid), #135 (Content-Security-Policy; labels enhancement + security — an extra lock, not a hole). Open bugs: none. Open pull requests: none. |
| Scheduled task for 6 Dec | The one-time task "Release 1.0.2 (6 Dec, 19:00)" ran on 6 Dec, found the failed build and released nothing. It is used up; no scheduled task is active. |
| Testing of 1.0.2 | The maintainer wrote on 4 Dec 2026 about the beta 0.9.3.1: "all works fine in the beta". Not tested by Claude (it can't open the app): the new screens in the real app window, "Download default" against the real GitHub from the app, Higgsfield with a real account, the Skills folder with the real Claude CLI. The fix for #131 was tried for real on Ubuntu 24.04 (a group of test programs, a bystander program survived) and by the tests on GitHub; it was never tried with a real VS Code on a Linux desktop. |
| MCPs from YAML files (1 Dec 2026) | Plan `docs/plans/done/MCP-YAML.md`, #128. The new screen text (a card "from the MCP folder") was never seen in the real app. |
| Higgsfield (1 Dec 2026) | Plan `docs/plans/done/HIGGSFIELD.md` approved: the file `default/mcp/higgsfield.yaml` and the wiki article. Not tried with a real Higgsfield account (MCP rule: no checks). It needs a one-time sign-in in a terminal. |
| MCP documentation for agents (1 Dec 2026) | `docs/AGENT-GUIDE.md` §9: how the MCP folder works and the maintainer's rule for adding an MCP (plan, YAML file, documentation; after his approval done; only two open questions). |
| Skills from the Skills folder (1 Dec 2026) | Plan `docs/plans/done/SKILLS-FOLDER.md` approved (#129) and built: `data/skills/<name>/SKILL.md`, copied into the project that names it, copied again on a change unless it was changed in the project. No screen changed. No default skills. `docs/AGENT-GUIDE.md` §10 says how it works. |
| "Download default" (1 Dec 2026) | Plan `docs/plans/done/DOWNLOAD-DEFAULT.md` approved (#130) and built: a button in the MCP tab and in the Skills tab gets the defaults from `default/mcp/` and `default/skills/` of the branch `main` on GitHub. No plan checks (his decision); one normal test with a stand-in for GitHub. Never tried against the real GitHub from the real app. |
| **1.0.3** (closed 7 Dec 2026, released 8 Dec 2026 by fast track) | The maintainer, 7 Dec 2026: "next will be 1.0.3". One plan is built into it: **Dashboard: the old Overview parts as blocks** (`docs/plans/done/DASHBOARD-OVERVIEW-BLOCKS.md`, Ready 2 Deploy 7 Dec 2026, built the same day). The old dashboard below the dynamic one is gone from the Overview; Tiles, Coming up, Open tasks and Recently changed are entries in "Add block" and look and work as before (`what: overview`, `show: tiles / upcoming / open / recent`). Its wiki pages wait in `docs/wiki-next/v1.0.3/`, its notes are in `docs/releases/v1.0.3.md`. No GitHub issue was opened for it (the maintainer was asked and did not answer). Tested: the plan check on Windows and Linux (57 steps), the contract tests, and the changed screen in Chrome with the old test server (both menu layouts, light and dark, phone width). Not tested: the real app window, and Save from the real screen against the 1.0 app server. The version was closed the same evening (see the row "Betas of 1.0.3"). The branch `check/dashboard-overview-blocks` held the saving change for the plan check; that change is on `main` now. |
| Meeting of 8 Dec 2026 | The maintainer showed the beta 0.9.4.2 to his users (about 45 in total): "the people like the new beta". Two things came back: the update hiccup (#134) and the wish to work together (#122). |
| **Betas of 1.0.3** (7 Dec 2026) | The maintainer closed 1.0.3 on 7 Dec 2026 for a meeting on 8 Dec ("close the release, build a beta"). **0.9.4.2** is the complete beta (Overview blocks, Folders, .gitignore, Editor, serde_json update): <https://github.com/GFGMNET/Workspace/releases/tag/v0.9.4.2>. **0.9.4.1** is the same without the Editor, built first as a fallback. Both pre-releases, Windows and Linux, signed; notes in `docs/releases/v0.9.4.2.md` and `v0.9.4.1.md`. Numbering 0.9.4.N chosen by Claude as the next in line; he can change it. Test days by the rule in `CLAUDE.md`: 7 to 12 Dec 2026, release on 12 Dec if no bug is reported. **No scheduled task is set for 12 Dec** — the maintainer was asked on 8 Dec and has to say yes first. Checked in the Linux package: the Editor, Monaco and the new Files definition are inside. Not tested: the beta in the real app window. Seen twice on Windows on 7 Dec: `dev/tests/contract/vcs.test.js` fails when its own helper Git server is not reachable yet ("Failed to connect to 127.0.0.1"); a second run passes. No issue opened for it yet (ask the maintainer). |
| **Folders** (7 Dec 2026, in 1.0.3) | Plan `docs/plans/done/FOLDERS.md`, Ready 2 Deploy and built on 7 Dec 2026. `folder:` under a feature in `project.yaml` names where it saves (it already worked; now tested and described); new: the same for an MCP (`folder:` of its entry under `mcp:`) and for ComfyUI's results; the built-in Files and Scripts use the project's own folder (`folder: .`, `version: 2` — existing projects keep the old ones until "Use the new version"). The Scripts screen was repaired so files open with the root folder; "Save as template" was repaired so chats are never copied when a feature sits on the root folder. Known and accepted by the maintainer: a project with `files: {}` written by hand jumps to the new version at the update (gap in `retarget`, `builtin.rs`, since 1.0.1) — the release notes tell users to move `files/` and `scripts/` themselves. Tested: the plan check on Windows and Linux (50 steps, 49 OK, the accepted one failed), contract tests. Not tested: the real app window. The branch `check/folders` held the changes for the plan check; they are on `main` now. |
| **A .gitignore in every new project** (7 Dec 2026, in 1.0.3) | Plan `docs/plans/done/GITIGNORE.md` (#124), Ready 2 Deploy and built on 7 Dec 2026: `create_project` and `add_examples` write the file once, unless one is there or the project has `location:`. The FAQ template was wrong (comments behind the names) and was corrected in the wiki on 7 Dec 2026. Tested: the plan check on Windows and Linux (18 steps) and the contract tests. |
| **Editor** (7 Dec 2026, in 1.0.3) | Plan `docs/plans/done/EDITOR.md`. The VS Code tab sometimes stayed black; the maintainer chose Monaco (the editor part of VS Code) and approved the layout from pictures: a switch **Project / Files** on the project page, Files = file list + editor, a maximize button, two files side by side. He said on 7 Dec 2026 "if no checks break for the editor it will be ready2deploy"; the check passed (45 steps, Windows + Linux, Chromium + WebKit) after mistakes in the check itself were corrected. Built the same day: Monaco 0.52.2 is in `app/public/vendor/monaco/vs` (13 MB, brought by the workflow "Update bundled libraries", input `monaco`); `app/public/editor.js`; the VS Code tab and the buttons "Open in VS Code" are gone from the screens. **Still open (part 8, step 3 of the plan):** the VS Code part inside the program (`ide.rs`, `/api/ide…`, `/api/fs/vscode`, `ide:` in settings.yaml, `services.test.js`, `ide-check.yml`, the plan checks `vscode`) is unused but still there — take it out in a step of its own. Tested: the plan check, and `dev/tests/ui/editor.test.js` (the real app page with the real Monaco: here in Chrome, on GitHub in Chromium and WebKit on Windows and Linux). Not tested: the real app window (WebView2 / WebKitGTK). Why 0.52.2: it is the version the check ran with; newer versions were not tried (the weekly library check will say that a newer one exists). |
| Electron leftovers (7 Dec 2026) | The maintainer asked to remove all old Electron parts where feasible. Removed: the Electron step of the workflow "VS Code tab check" (`ide-check.yml`), the code of the old Node test server that only ran inside Electron, and comments that named Electron. Left on purpose: the Rust app still takes over secrets that the old 0.x app protected (`electron_key` in `app/crates/pw-core/src/secrets.rs`) — removing it would lock the secrets of users who come from 0.x; and the documents that name Electron as history (README, wiki *Moving to 1.0*, DESIGN, REQUIREMENTS, MIGRATION-RUST, old release notes, CLAUDE.md). |
| Open issues (14 Dec 2026) | #132 (stale security-check notice), #133 (Mermaid update), #135 (Content-Security-Policy). Open bugs: none. #134 (update window, fixed in 1.0.4), #137 and #138 (Any LLM, 1.0.4.1) are closed. |
| Plans | Released: everything up to 1.0.4.1, all in `docs/plans/done/` (EDITOR and WORKING-TOGETHER each have one step open, see "Start here"). Open plans: none. |
| Wiki | `docs/wiki/` is current for 1.0.4.1 (new page `LLM.md` replaced `Claude.md`; Chat, Skills, MCP, the MCP pages, FAQ, Secrets and others changed). Nothing waits in `docs/wiki-next/` |
| README | `README.md` is the one of 1.0.4.1 and the same as `docs/readme-next/README.md` ("Upcoming changes": nothing planned) |

## What comes next

**1.0.4.1 is out since 14 Dec 2026** (fast track, see the row "Latest release"). Its wiki pages are in `docs/wiki/`, the
README is the one of 1.0.4.1. No version is open; the next one opens when he asks for a feature for it. One step of the
Editor plan is still open (the unused VS Code part inside the program, see the row "Editor") — ask him when it comes out.

**How it goes from now on (the maintainer's rules of 8 Dec 2026 — all in `CLAUDE.md`):**

| Step | What happens | Who says go |
|---|---|---|
| A feature is asked for | skill `write-plan`. He describes the workflow and how it feels for the user; how it is built is your job and is not asked back. Open points are only questions he must answer so that you can build | he asks |
| Risks | he rates each one himself (1 major, 2 normal, 3 minor). A major risk = no release: avoid it where possible, or solve it | he rates |
| Checks | written and run only at his word ("run the checks") | he says so |
| **Ready 2 Deploy** | his approval **and the word to build**: build it (skill `build-feature`), push it, get the tests green — don't ask again | he says it once |
| The open version | open for **5 workdays** (Mon–Fri) from its first feature, then closed by itself; he can close it earlier | the calendar, or he |
| A closed version | gets nothing new — only security patches and fixes for bugs of its test days | — |
| Complete beta → 5 test days → release | as before (release rule); the release needs his OK | he gives the OK |
| **Fast track** | only at his word: the test period is skipped. Answer first with: which date and time? · the changes in short · the risks of every feature in it. A fast-track feature with no version planned = a four-number version on top of the latest release | he asks for it |

When the maintainer asks for something:

1. **A new feature or an upgrade** → the table above.
2. **A bug** (he sets the label `bug`) → fix it in the next version; a serious one or a security hole → urgent fix version
   with four numbers (1.0.1.1) as soon as possible.
3. **A pull request from someone else** → skill `check-pull-request`; only he merges.
4. **Ideas from others** → remind him of the vote workflow (he creates the vote issue, closes theirs with a link).

Ideas already looked at and set aside (don't offer again unless he asks): see `CLAUDE.md` (OpenGame, skills from the internet,
feature-request tools, signing options).

## Scheduled tasks

None (8 Dec 2026; 1.0.3 came out by fast track, so no task for 12 Dec is needed). All earlier scheduled tasks were switched off on 25 Nov 2026. If a complete beta of a version goes out, the rule in
`CLAUDE.md` says to set a one-time task for test day 5 — only with a scheduler you actually have; otherwise tell him the date.

## Working environment (check what applies to you)

- GitHub: REST through `gh api` only. GraphQL is blocked. Releases are created by workflows, not by hand.
- Rust can't be built locally (crates.io is unreachable). Push to `main` and let `rust.yml` build and test on GitHub. Logs: `gh api …/jobs/<id>/logs`.
- Node `fetch` behind the proxy needs `NODE_USE_ENV_PROXY=1`.
- Before committing: `node dev/tests/smoke.js`. Against the Rust app (`PW_SERVER_CMD`, `PW_MCP_CMD`, `PW_YAML_CMD`; build it as in AGENT-GUIDE §12): contract tests `node dev/tests/contract/run.js`, YAML `node --test dev/tests/yaml-corpus/yaml.test.js`.
- Commit messages end with the attribution lines your own tool asks for. Fixes say `Closes #n`.

## Automatic things on GitHub (so you don't wonder)

- **Publish wiki** (`wiki.yml`) runs on every push, daily, and when an issue labelled vote/bug/hiccup/security changes. It fills the lists on the wiki pages
  (`dev/tools/vote-counts.js`, `dev/tools/issue-list.js`). The copies in `docs/` keep a placeholder row on purpose.
- **Duplicate check** (`duplicate-check.yml`) runs on new ideas (label `idea`) and bugs (label `bug`). It comments similar issues and adds `possible-duplicate`.
- **Rust security check** runs weekly. On a finding it opens an issue with the label `security-check`. The real problem then gets its own `security` issue.
- Form **New idea** (`.github/ISSUE_TEMPLATE/new-idea.yml`) adds the label `idea`.
- **Bundled libraries** (`security.yml`) checks everything in `dev/tools/vendor.json`: Mermaid, highlight.js, the YAML library of the old test server, and Monaco (since 1.0.3). It opened #133 (Mermaid) on 7 Dec 2026.

## Open questions / waiting for the maintainer

- Vote ideas: none open. #122 (working together in a shared folder) was closed as done on 8 Dec 2026 (Working together, 1.0.4); #118 was closed as not planned and #124 was built (both 7 Dec 2026).
- Asked on 8 Dec 2026, no answer yet: an issue for the Editor screen test that failed twice on the first try on Windows in WebKit (row "Latest release"); an issue for the Windows test that sometimes fails (`dev/tests/contract/vcs.test.js`); whether the beta numbering 0.9.4.N is fine; when the unused VS Code part comes out of the program.
- **Decided by the maintainer on 8 Dec 2026:** **documentation is always updated, with every change, without him asking** — all documents the change touches, for users and for assistants (AGENT-GUIDE §5, skill `build-feature`). He had to ask twice at the 1.0.3 beta and finds it annoying to ask at all. Every release also ends with a pass over every document (step 3 of the skill `release`). A beta is only something to test that he asks for in the chat.
- **Decided by the maintainer on 8 Dec 2026 (11:25): closed versions and fast track.** A closed version gets nothing new, only security patches and fixes for bugs found in its test days. Fast track skips the test period, only at his word; plan Ready 2 Deploy, green tests, security gate and his OK stay. A fast-track feature with no new version planned comes out as a four-number version on top of the latest release (after 1.0.3: 1.0.3.1). Written into `CLAUDE.md` and the skill `release`. He added "Or Fast Track" to his chart `docs/workflow_release.md` himself. **Added by him at 11:36:** when he asks for a fast track, the assistant answers with three things in short, clean text — asks for which date and time, lists the changes of the release in short, and sums up the risks of every feature that goes into it. **Not decided:** anything beyond that (for example whether he gets a beta of it first). The first fast track was 1.0.3, the same day (11:47).
- **Decided by the maintainer on 8 Dec 2026 (12:32): a version is open for 5 workdays** (Monday to Friday, Saturday and Sunday don't count), from the first feature asked for it; then it is closed by itself (`CLAUDE.md`). **1.0.4 was open from 8 Dec (first feature: Working together) and was closed by him the same day at 18:18 and released by fast track.** His users send more ideas by mail; he wants them in 1.0.4 if possible, each needs a plan he approves. **Ready 2 Deploy is the word to build** (his rule of 8 Dec, 12:42: he approved it once and does not approve it again — build it, push it, tests green, into the open version; in `CLAUDE.md` and the skill `build-feature`). So **Working together is being built since 8 Dec 2026, 12:45**, for 1.0.4 (at 12:29 he had said "no at the moment" to a beta of it alone; the beta comes when 1.0.4 closes). **Talked about, not set up, waits for his word:** a daily job on GitHub that builds the complete beta by itself on the closing day, with the closing day and the beta number in a small file.
- **In 1.0.4, on `main` (8 Dec 2026, at the maintainer's word "check all features … and include these into 1.0.4"):** a new project no longer gets the folder `ticketsystem` — the tickets live on the GLPI server and nothing was ever saved there (`sync_project` in `projects.rs` skipped only GitHub issues). All 19 built-in features were looked through with the real app server: every other folder is used by its feature. Test: the last one in `dev/tests/contract/folders.test.js`. Existing empty folders stay. He had asked whether so many folders in a new project are a bug; it is how the app is built (a folder per feature that saves files, made with the project) — an idea he did not ask for: make a folder only when the first thing is saved in it. At his word (13:13) `docs/GETTING-STARTED.md` §4 now explains the folders with two examples, the default and named folders (both tried with the real app server). What happens when `folder:` is added later (the new folder is made, the tab looks only there, the old files stay in the old folder — tried with the real app server) is in the wiki FAQ, not in getting started: his word (13:29).
- **Stopped by the maintainer on 8 Dec 2026, 10:09 — unsolved:** the plan `docs/plans/done/WORKING-TOGETHER.md`. He sees an old version of the document (the state of 09:37, when Claude had written its own ratings next to the risks) on 10 clients when he opens it his usual way; with the direct link to the file on `main` he sees the new one. GitHub's own answers (latest change of the file, test runs on it) show the new version, and no other branch holds the file. The document was removed and created new at 10:05 on his word; that did not change what he sees. Claude did not find out which way of opening shows the old copy; he called Claude's guess (the app's Version Control tab) "totally wrong" and stopped the work. **His trust is at zero over this. Don't argue it again — first find out, with him, where the old copy comes from.** The plan itself: see the row "Plans" above. **Taken up again on 8 Dec 2026, 10:25:** he gave a new assistant session the direct link to the file on `main` and went on with the risks there; the plan was changed at 10:35 (function 8, the changed solution, his new ratings). Where his old copy came from was not looked into in that session and is still not known.
- There is **no devlog file** in the repository. The maintainer named one on 8 Dec 2026 ("devlog, handover, agent"); he was told that none exists. Don't create one unless he asks.
- The idea channel in the app: paused for review (see `CLAUDE.md`). Don't suggest new tools.
- His workflow charts: `docs/workflow_issue.md`, `docs/workflow_bug.md`, `docs/workflow_hiccup.md`, `docs/workflow_secruity.md` (his; leave them).
