# Working on Project Workspace (rules for Claude and other agents)

Read this first (then `docs/HANDOVER.md` for the current state). Last brought up to date: 14 Dec 2026 (the maintainer: "you are allowed to update claude.md"). The maintainer is not a developer: talk to them in plain words, short, no jargon,
and only ask when a decision is really theirs.

## What this is

A file-based project workspace (no database) with a GUI, a chat with any LLM (Claude CLI, or any LLM by its address — plan
ANY-LLM) and a built-in editor.
- `app/` — the app: Rust + Tauri (`app/crates/`: `pw-core`, `pw-server`, `pw-app`), released since 1.0.0, and its screens
  (`app/public/`). Every folder path of the program is written once, in `app/crates/pw-core/src/paths.rs`.
  `docs/MIGRATION-RUST.md` is history. The old 0.x Node.js server and the Electron app are removed.
- `default/` — what comes with the app: built-in features, MCP files, skills. `examples/` — the example projects.
- `dev/` — everything for development: `tests/`, `checks/` (plan checks), `tools/`, `signing/` (the certificate).
- `docs/` — `DESIGN.md` (how everything works), `REQUIREMENTS.md` (everything wanted, with status),
  `GETTING-STARTED.md`, `wiki/` (published to the GitHub wiki by a workflow), `wiki-next/` and `readme-next/` (pages of a
  version that is not out yet), `plans/` (planned features), `releases/vX.Y.Z.md` (release notes); for assistants:
  `HANDOVER.md`, `AGENT-GUIDE.md`, `LAYOUT-AND-DESIGN.md`, `SKILLS.md`.
- `dev/tests/contract/` + `dev/tests/yaml-corpus/` — the safety net, run against the Rust app. `dev/tests/ui/` — screen
  tests in a real browser. Their repository paths are written once, in `dev/tests/paths.js`.

## Rules

- **Never** touch, copy or commit a client's `data/` folder. Test data lives in temp folders.
- **No release without the maintainer's OK** (exception: betas — pre-releases that installed apps
  never pick up; he asks for one in the chat when he needs something to test). Release steps: `.claude/skills/release/SKILL.md`.
- Every bug or improvement you find → a **GitHub issue** (labels: bug / enhancement / security).
  Commits that fix one say `Closes #n`.
- Keep **docs current** with every change: DESIGN.md, REQUIREMENTS.md, the wiki pages in `docs/wiki/`, the next release
  notes in `docs/releases/`. Plain words, short sentences.
  **Decided 2026-12-08: documentation is always updated, with every change, without him asking** — every document the
  change touches, for users and for assistants (HANDOVER, AGENT-GUIDE, LAYOUT-AND-DESIGN, the skills, this file). Search all
  documents for what the change adds, changes or removes; say in the report which were updated. Every release ends with a
  pass over every document (skill `release`). Not updated on purpose: his workflow charts, history documents, old plans
  and old release notes.
  Release notes are detailed for users — what is new or changed and how to use it — following `docs/releases/TEMPLATE.md`
  (decided 2026-11-24); the README table stays short.
- Run `node dev/tests/smoke.js` (screens' syntax) before committing; against the Rust app (`PW_SERVER_CMD`, `PW_MCP_CMD`,
  `PW_YAML_CMD`): contract tests `node dev/tests/contract/run.js`; YAML: `node --test dev/tests/yaml-corpus/yaml.test.js`.
- GitHub: use the REST API through `gh api` (GraphQL is blocked in Claude's environment). Releases and workflows are started
  with `gh api -X POST repos/GFGMNET/Workspace/actions/workflows/<file>/dispatches -f ref=main`. Creating/deleting releases
  directly is not allowed from Claude's environment — workflows do it.
- **The desktop app can't be built in Claude's environment** (crates.io is not reachable). The core and the server (`pw-core`, `pw-server`) can, from the branch `rust-vendor` — how: `docs/AGENT-GUIDE.md` §12 (found 2026-12-08). For everything else, and always for Windows: push to `main` and let
  `.github/workflows/rust.yml` build and test on GitHub (Linux + Windows); read the job logs with `gh api …/jobs/<id>/logs`.
  The workflow runs the YAML corpus (`PW_YAML_CMD`) and the contract tests (`PW_SERVER_CMD`) against the Rust binaries.
- **No clutter (the maintainer, 11 Dec 2026: "i dont want clutter in anyway"):** no new branches — work goes to `main`
  only (the workflow branches `rust-vendor` and `rust-lock-update` stay). Nothing is left behind that is not needed: no trial
  branches, no leftover files of removed plans. Claude's environment can't delete branches on GitHub; old ones are deleted by him.
- Security: the server only listens on 127.0.0.1 with Host/Origin checks; app-private files (`.secrets.json`, `.ide-token`, `.app/`)
  are never served; secrets are never written into project folders (`${secret:name}` → `${PW_SECRET_NAME}`).

## Decisions already made (don't ask again)

- **1.0.0 and 1.0.1 released 2026-11-26, 1.0.2 on 2026-12-07, 1.0.3 and 1.0.4 on 2026-12-08, 1.0.4.1 (Any LLM) on 2026-12-14, 1.0.4.2 (clean repository structure) on 2026-12-16** (1.0.3, 1.0.4, 1.0.4.1 and 1.0.4.2 by fast track, at his word — 1.0.3 on day 2 of its test days, 1.0.4 closed and released the day it was built; where things stand: `docs/HANDOVER.md`). 0.x (Node/Electron) is deprecated: no more 0.x releases; the 1.0 code freeze is over. 1.0 = Rust + Tauri (go after the prototype, 2026-11-16).
- 1.0 drops the Node.js package (start.bat/start.sh); screens stay as files on disk; no macOS and no arm64 version (dropped 2026-11-18, #56, #64); Windows 11 only — Windows 10 not supported (#73).
- Signing: GitHub account is protected (done). Windows software is only released **signed**. SignPath Foundation declined (2026-11-19).
  **Decided 2026-11-19: own (self-made) certificate, stored in the repository (no password) — plan
  `docs/plans/done/SIGNING.md`.** Earlier: 1.0 for Windows waited for a signing way that fits (`docs/plans/done/RELEASE-TRUST.md` §6 — options and prices checked; don't offer
  the declined ones again: Microsoft Store, Certum, unsigned, paid ~€230+/year). 0.x stays unsigned. No signing keys on anyone's PC.
  Before presenting any signing option: first check that a **private person in Germany** can buy/use it (with a source that
  says so) — if that can't be confirmed, don't present it. Checked and not possible: Azure Trusted Signing (companies only in the EU),
  Sectigo/Comodo (no individual purchase confirmed).
- 1.0 is called **Workspace** everywhere (window, tray, `Workspace.exe`, `workspace`, `workspace-server`, zips `workspace-v…`); decided 2026-11-18 (#77).
- Ticketsystem = GLPI 11 only, by entity, in **1.0** (moved from 1.1 on 2026-11-19; osTicket dropped; #59 is closed). Versions (Git first, then SVN; server by IP + port) in **1.0.1**. VS Code (VSCODE.md) was in 1.0 to 1.0.2; the Editor replaces it in 1.0.3 (see "Editor" below).
  **Versions (history):** 1.0 and 1.0.1 (with all plans of that time: BUILTIN, VERSION-CONTROL, COMFYUI, FORGEJO, LAYOUTS, BLENDER,
  UNITY, UNREAL, LMSTUDIO, HELP, GODOT, OPENSCAD, FREECAD, DASHBOARD) both came out on 26 Nov 2026 at his request, 1.0.1 without a
  beta and without test days. The rule below was not changed by that and applies to every version.
  **Release rule (2026-11-25; written for 1.0.1, valid for every version):** when everything is built, a complete 1.0.1 beta starts 5 test days; no bug
  (label `bug`) in those 5 days → 1.0.1 is released on day 5; a bug in those 5 days → the release moves ONCE by 5 days and brings all fixes;
  bugs found in the extra days go into the next version; hiccups never delay. A new feature asked for once the complete beta is out (test days or extra days) never goes into 1.0.1 — it goes into 1.0.2 (decided 2026-11-25). **Every version after 1.0.1 works the same way** (maintainer, 2026-11-25: "as quick and secure as possible"): he asks for a feature → plan → Ready 2 Deploy → built into the next version → complete beta → only then is the release date set (day 5 of the test days, or once 5 days later) — no release dates fixed in advance. **Several features in one version — how long a version is open (decided 2026-12-08, the long-term way is on now):** a version is open for **5 workdays** (Monday to Friday; Saturday and Sunday don't count), counted from the first feature asked for it, that day included. In that time the features he asks for go into it. After the fifth workday the version is closed by itself; he can still close it earlier with "close 1.0.x". Then the complete beta is built and the test days start. (Until 2026-12-08 a version stayed open until he closed it — way B of 2026-11-25.) (1.0.4 was opened by Working together on 8 Dec 2026 and closed by him the same day. A plan draft does not open a version (9 Dec 2026: Claude had counted a draft as the first feature of 1.0.5 — wrong).) When he closes a version, plans that are not Ready 2 Deploy stay out, and Claude warns him which ones are not in the release. A plan he changes after Ready 2 Deploy loses that state until the new part is checked and he approves again. **Upgrades** (an existing feature gets new functions, e.g. Version Control: write and push) go the same way as a new feature, with their own short plan "<Feature>: <upgrade>" that refers to the existing plan; a built-in feature's `version:` goes up (2026-11-25). When the complete beta is out, Claude sets a one-time
  scheduled task (cloud) for day 5 that applies this rule (security gate included). The old daily 5-day release train stays off.
  Never push while a release build runs.
  (History: the 1.0 timing of 2026-11-25 — pre-flight check, code freeze, release on 27 Nov — is over. On 2026-11-24 the versions were 1.0.1–1.0.5 every 5 days; rule "rather merge releases than go up in the version number".)
  The whole data folder is not versioned.
- Git history inside the app for the tool itself: not wanted (the tool's repo is only for development).
- **Editor (decided 2026-12-07):** the VS Code tab sometimes stayed black, so Monaco (the editor part of VS Code, packed into the
  app) replaces VS Code **in total**; the feature VS Code is deprecated, the new feature is called Editor (plan `docs/plans/done/EDITOR.md`,
  1.0.3; #62 closed). Layout approved by him from pictures: switch Project / Files, file list + editor, maximize, two files side by side.
- **Folders (decided 2026-12-07):** `project.yaml` says where a feature or an MCP saves (`folder:`); features may share a folder; no
  special rules per feature baked into the program. Files shows the project's own folder; Scripts has no folder of its own
  (plan `docs/plans/done/FOLDERS.md`, 1.0.3).
- **Dashboard (decided 2026-12-07):** the old dashboard under Overview is gone; its four parts (Tiles, Coming up, Open tasks, Recently
  changed) are blocks to add in the dynamic dashboard, exactly as they were — no filter, no settings (plan `docs/plans/done/DASHBOARD-OVERVIEW-BLOCKS.md`, 1.0.3).
- **A `.gitignore` in every new project** (from #124; plan `docs/plans/done/GITIGNORE.md`, 1.0.3).
- **MCP folder, Skills folder, "Download default" (decided 2026-12-01, 1.0.2):** plans `MCP-YAML.md`, `SKILLS-FOLDER.md`,
  `DOWNLOAD-DEFAULT.md`; how they work and how to add an MCP: `docs/AGENT-GUIDE.md` §9 and §10.
- **His rules for every technical task (his own settings, written here on 2026-12-09 for every assistant):** 1) before building
  anything, restate his goal in one short list and wait for his "yes"; 2) build exactly what he asked for — don't swap in your
  own approach, suggest alternatives only if he asks; 3) look up every name, version, command and option you aren't sure of
  before you deliver — no guesses; 4) with every deliverable list what you tested yourself, what you only checked by searching
  and what is still a guess — if you cannot test it, say so in the first sentence; 5) never write "fixed" or "works" unless you
  have actually run it; 6) a yes/no question is answered starting with yes or no.
- **Working with him (his words, 2026-12-07/08):** finding what is missing or outdated is the assistant's job, never his — check it yourself before saying "done", and don't hand the checking back to him ("tell me what is missing"). Answers short **and complete from the first answer** — every answer, not only when he asks for short; the important point first, nothing important cut out, no flattery, no excuses (11 Dec 2026: cutting the important part "wastes tokens and needs a new round"). Don't ask what is obvious from what he said. An example he gives
  is an example, not a rule. He describes the workflow and how it should feel for the user; how it is built is the assistant's job
  and is not asked back to him. **Open points in a plan are questions he has to answer so that the assistant can build** — written
  as questions, about what the user experiences; the assistant's own technical choices are not open points (8 Dec 2026). When a plan changes, **update the plan first**, before any other work ("the order is important").
  Don't start checks until he says so ("i never said start it"). **Ready 2 Deploy is his approval and the word to build**
  (8 Dec 2026: "Ready 2 Deploy means I approved it once, so I don't see the reason to approve it again"): build it, push it to
  GitHub and get the tests green, into the open version, without asking again — **with no version open, nothing goes to
  `main`** (16 Dec 2026: a push to `main` without a version broke "Download default" in every installed app). A plan that is not Ready 2 Deploy is not built. Choosing a new screen layout: show three layouts as
  pictures, he scores each 0 (unusable) to 15 (perfect); a layout with 0–4 is replaced by a new one; none above 5 → three new ones.
- **Bugs and urgent fixes (decided 2026-11-25):** the maintainer alone decides bug or hiccup (he sets the label) and whether a bug is
  serious. Security holes are most likely serious; lost data is the user's responsibility (wiki Backup); "doesn't start" → FAQ first.
  A serious bug gets an urgent fix version with four digits (1.0.1 → 1.0.1.1; 1.0 → 1.0.0.1). The app compares all four numbers (#123). Betas are never numbered like 1.0.0.N (that form is for urgent fixes; decided 2026-11-25). Used so far: 0.9.3.N for 1.0.2, 0.9.4.N for 1.0.3 (0.9.2.N was planned for 1.0.1 and never used). He tests it as long as the fix needs; security holes are closed as soon as possible;
  the fix also goes into the next version, which keeps its date. A security finding in a version that is already out is always an urgent fix, as soon as possible (e.g. 1.0.1.1; 2026-11-25). Duplicate check (`duplicate-check.yml`): new ideas are compared with open ideas and votes, bugs (when he sets `bug`) with all bugs → comment + label `possible-duplicate`. Workflow flowcharts: the maintainer makes them himself (2026-11-25) — Claude doesn't create or change them unless he asks.
- **Closed versions and fast track (decided 2026-12-08):** a closed version gets nothing new — only security patches and the
  fixes for bugs found in its test days (release rule above). **Fast track skips the test period**, for a feature or a version,
  and only when he says so; what stays: the plan is Ready 2 Deploy, the tests are green on Windows and Linux, the security gate is
  clean, and he gives the OK for the release. A fast-track feature when no new version is planned goes out on top of the latest
  release with a four-number version — the next free number, the same line urgent fixes use (after 1.0.3: 1.0.3.1; a fix after that:
  1.0.3.2). Why (his words): many users ask for a feature "rather sooner than later", and after the meeting of 8 Dec all of them moved
  from the release to the beta. Users should use the release version; a beta is for testing — when the testers say "we need this
  now", fast track is the way.
  **When he asks for a fast track, answer with exactly this, short and clean text only** (8 Dec 2026): 1) ask for which date and
  time; 2) the changes of the release, in short; 3) the risks of every feature that goes into it, summed up (part 7 of its
  plan, with his ratings).
- **Vote for features (decided 2026-11-25):** unplanned ideas are GitHub issues with the label `vote`, created only by the maintainer
  (or by Claude when he asks); users vote 👍/👎 on the first post (comments stay possible — locking would switch votes off too).
  List: wiki page `Vote-for-features` (in docs/wiki and docs/wiki-next) + README link; sorted by 👍. Votes never move a release.
  First idea: #118 Skills from the internet (closed by him as not planned, 2026-12-07); #122 was closed as done on 2026-12-08 (Working together); open now: none. The counts are written into the wiki page once a day by the "Publish wiki" workflow
  (`dev/tools/vote-counts.js`, only on the built wiki page — never on main). Only ideas created by GFGMNET are listed (filter, 2026-11-25).
  Workflow for ideas from others (ask → new vote issue by him → close theirs with a link) — remind him of it.
- Feature requests from users (idea channel): **not cancelled — paused for review** (2026-11-23). Before going on, the whole workflow
  must be reviewed so it is not wonky and has no parts that can't be done. Latest idea (his): the user links his GitHub account in the app,
  sends "Request a new feature", it is saved on GitHub (repo `Workspace-requests`) and nothing happens until he approves; overview in the app
  (approved for all, own waiting ones), not approved in 15 days = rejected. Turned down (don't offer again): GitHub Discussions, e-mail,
  form services (Google/Microsoft/Tally), GLPI directly from the app, a "mailbox" receiver with automatic merging, Supabase, NocoDB.
  Not fitting: Fider (no bot protection), GLPI (no sign-up). Suggested, not decided: Discourse, PocketBase. Goal: as little spam as possible.
  Don't loop: no new tool suggestions one after another — first the review.

- Game prototypes (OpenGame, github.com/leigest519/OpenGame): **skipped** (2026-11-24) — the maintainer's rule was "only if it works
  with a smaller local model". Checked (plan check `opengame`, Qwen2.5-Coder 7B in LM Studio): no game, the model can't get through
  OpenGame's long instructions in time on a normal PC. Alternatives looked at: OpenGameBuilder (fixed game types, 5% royalty),
  Genex Desktop (no Windows). Don't offer again unless the maintainer brings it up.

- Skills from the internet (paste a skills.rest / skills.sh / GitHub link → info → install at your own risk): **later, not planned**
  (2026-11-25, "nice to have"). Checked and feasible (`dev/checks/skills-online-check.js`, 18/18 on Windows + Linux); the plan
  draft had 6 open points (button, warning text, same name, size limit, keep the source, keys → Secrets). Only when he asks for it. Its vote issue #118 was closed by him as not planned on 2026-12-07.

- **Security gate (decided 2026-11-24):** before every release (1.0 and each version after it) and when a version is built, the
  security checks run and must be clean: "Rust security check" (rust-security.yml, cargo-deny: known vulnerabilities in the
  1.0 app's libraries) and CodeQL (code scan). A finding is fixed first, like a bug (Rust library: Actions "Rust lock update"
  with the crate names → commit the new app/Cargo.lock from branch `rust-lock-update`). Never release with a failing security check.

- **Pull requests from others (decided 2026-11-24):** only the maintainer and Claude change the repository; others fork it and send a
  pull request. Before the maintainer merges one, Claude checks it and tells him in plain words whether it's OK: what it changes,
  tests and security checks green (CI on Windows + Linux, Rust security check, CodeQL), no secrets or client data, the plan rules
  (a new function needs a plan the maintainer approved), docs updated. Only the maintainer merges. A built-in feature from a pull
  request (`default/features/`) also gets a test before it goes into a release.

## How plans are written (decided 2026-11-19, by the maintainer)

Every plan has exactly these parts, in this order:

1) Name:
2) Planned release version:
3) Feasible? Checked per function, with the result (simple list)
4) Description
5) Open points, only about this feature
6) Decisions, only about this feature
7) Risks
8) Detail workflow

The functions come from the maintainer — never plan from your own guess, ask first. Anything in a plan that is not the maintainer's
own words or decision (design details, extra checks, extra steps, suggestions) goes into point 5 as a question — never into
points 4, 6 or 8 as if decided. Before showing a plan, list yourself what in it was not requested. A function that is not checked
or whose check failed cannot be approved. Checks live in `dev/checks/`. **`docs/plans/` holds only open plans; a plan that is released (or replaced) moves to `docs/plans/done/`** (the maintainer, 11 Dec 2026: so it is clear what is open just by looking into the plans folder) — the release moves the plans of its version. A check must make sense: it tries the real app and the real service as far as they can be reached — not a stand-in the assistant builds from a documentation (2026-12-09). Before work starts, the maintainer
gets the open points and risks, and nothing begins until they have seen them. While building: if a step cannot be
done as planned, stop and ask the maintainer — no new design on your own.
A plan that is not **Ready 2 Deploy** when its version is due is skipped: it moves to a later version (decided 2026-11-19).
Part 3 is a list, one line per function with its result — a failed check stands in that list too (2026-12-07).
Part 7: the maintainer rates each risk himself — 1 major, 2 normal, 3 minor; never write a rating for him. A risk is something that can go wrong with the feature itself. How an outside service works (content leaves the PC, it costs money, it can be down) and what the user decides himself (which model, what he writes into a file) are not risks of the feature (2026-12-09). The assistant's own work is not a risk and not an open point either: that something could break while building, that tests have to be rewritten, in which order or in how many steps it is built — the assistant checks and decides that itself (2026-12-09: "the open question and the risk show that you don't understand" the goal). A plan with a major risk gets into no release: the risk has to be solved first (2026-12-08).
Release timing for every version: complete beta → 5 test days → release, or once 5 days later
if a bug is reported in the test days (decided 2026-11-25; the daily "release train" of 2026-11-23 is switched off).
The README as it should look after the next release is kept in `docs/readme-next/README.md`; the release copies it over `README.md`
(decided 2026-11-25) — keep it current with every change of that release.
Wiki pages of a version that is not out yet go into `docs/wiki-next/vX.Y.Z/` (not `docs/wiki/`, which is published on every push);
the release of that version moves them into `docs/wiki/` (see `docs/wiki-next/README.md`).
MCPs (decided 2026-11-20): named after the program they use (Blender, Unity, Unreal); use the existing solution if possible;
no checks and no test phase — instead a wiki article with what is needed and how to connect; since 1.0.2 (decided 2026-12-01, plan
`docs/plans/done/MCP-YAML.md`) an MCP is one YAML file in the MCP folder `data/mcp/` (the ones that come with the app: `default/mcp/`) and a
project names it under its feature MCP (`mcp:` in `project.yaml`) — `programs:` is gone; adding an MCP needs the plan, the YAML file and
the documentation, nothing else;
no own beta for an MCP — it goes out with the release of its version; every result of an MCP is saved in the Workspace project, in the
folder named after the MCP (`blender/`, `unity/`, …; the app tells Claude in the chat), or in the folder the project names for it (`folder:`, 1.0.3). The **wiki article is required**: an MCP is
only released together with its wiki article (what is needed, how to connect the program and the app, an example for the chat).

## Where the maintainer is needed

He decides: what a feature does, when a plan is Ready 2 Deploy, when a version is closed, bug or hiccup, the OK for every release,
the look of the app. Decided 2026-11-17: in 1.0 the window's X quits the app (no hiding to the tray).
(History, all done: build everything first, one beta test, signing last, versions 0.9.0 / 0.9.1 / 1.0.0 — decided 2026-11-16.)
Everything else: keep going and report progress briefly.
