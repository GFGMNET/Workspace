# Agent guide: how to work on Workspace

For any AI model (or new developer) that takes over. It explains **how to build** and **what to consider**.
The rules and the maintainer's decisions are in [`CLAUDE.md`](../CLAUDE.md) — they win over anything here.

## 1. Read in this order

1. [`CLAUDE.md`](../CLAUDE.md) — rules and every decision (don't ask again what is decided there).
2. [`docs/HANDOVER.md`](HANDOVER.md) — where things stand, what comes next.
3. This guide.
4. [`docs/LAYOUT-AND-DESIGN.md`](LAYOUT-AND-DESIGN.md) — the fixed look. **Read before touching any screen.**
5. [`docs/SKILLS.md`](SKILLS.md) — step lists for release, security gate, building a feature, writing a plan, checking a pull request.
6. [`docs/DESIGN.md`](DESIGN.md) — how everything works (files, settings, routes, security). Look things up there.

## 2. The maintainer

- Not a developer. **Plain words, short sentences, no jargon.** Ask only when a decision is really his.
- **Nothing he didn't ask for without his OK**: no labels, posts, comments, closing, releases, deleting, new tools, new rules.
  Doing something he didn't ask for has cost trust before.
- When he gives a list of steps, do them **in that order, nothing added, no warnings** he said he doesn't want.
- He decides: bug or hiccup, serious or not, which ideas become features, when a version is closed, the look of the app.
- He draws the workflow flowcharts himself (`docs/workflow_*.md`) — don't create or change them.
- Report progress briefly; tell him when something is done.

## 3. The project in one page

- **What:** a desktop app (Windows 11 x64, Linux x64) for many kinds of projects. No database: everything is files in a
  `data/` folder. `project.yaml` lists *which* features a project has (each becomes a tab); `data/features/<key>.yaml` says
  *what* a feature is: `stores:` (how it is saved) + `layout:` (how it looks).
- **Version:** 1.0.4.1 (14 Dec 2026, fast track: Any LLM). Before it 1.0.4 and 1.0.3 (both 8 Dec 2026, fast track). The app is **Rust + Tauri**. The old 0.x (Node + Electron) is deprecated.
- **Where things go:**

| You want to … | Go to |
|---|---|
| change file logic (features, projects, items, YAML, secrets, search) | `app/crates/pw-core/src/` |
| add or change an HTTP route, talk to another program | `app/crates/pw-server/src/` (routes: `lib.rs`) |
| change the window, tray, reminders | `app/crates/pw-app/src/main.rs` |
| add a screen for a layout | `app/public/views.js` (`VIEWS.<layout>`) — keep the look (LAYOUT-AND-DESIGN.md) |
| change the editor for the project's files (the switch Project / Files, since 1.0.3) | `app/public/editor.js` (§11) |
| add a built-in feature | `default/features/<key>.yaml` |
| add tests | `dev/tests/contract/<name>.test.js` (and Rust `#[cfg(test)]`); screen tests in a real browser: `dev/tests/ui/` |
| write user docs | `docs/wiki/` (published on every push!) or `docs/wiki-next/vX.Y.Z/` for a version not out yet |

- **Folder paths** are written once: the program's in `app/crates/pw-core/src/paths.rs`, the tests', checks' and tools' in
  `dev/tests/paths.js`. Never write a folder name of the repository anywhere else.

## 4. Your environment (what doesn't work, and the way around)

| Limit | Way around |
|---|---|
| Rust can't be built (crates.io not reachable) | push to `main`; `.github/workflows/rust.yml` builds and tests on Linux + Windows. Read logs: `gh api repos/GFGMNET/Workspace/actions/jobs/<id>/logs` |
| `rust.yml` only runs when `app/**`, `default/**`, `examples/**`, `dev/tests/**`, `dev/signing/**` change | docs-only commits don't start it; check the last code commit's run |
| GitHub GraphQL is blocked | use the REST API: `gh api …` |
| creating/editing/deleting releases directly is blocked | workflows do it (`build-rust.yml`); release text changes: the maintainer does them |
| a new crate or a crate update needs `Cargo.lock` | workflow *Rust lock update* (`rust-lock-update.yml`, input `crates`), then take `app/Cargo.lock` from branch `rust-lock-update`. Builds use `--locked` |
| no access to the maintainer's PC unless linked | ask him to attach files, or do what can be done here |

Commands: `node dev/tests/smoke.js` (screens' syntax); against the Rust app (`PW_SERVER_CMD`, `PW_MCP_CMD`, `PW_YAML_CMD`, see §12):
`node dev/tests/contract/run.js` (API tests), `node --test dev/tests/yaml-corpus/yaml.test.js` (YAML corpus). Start workflows: `gh api -X POST repos/GFGMNET/Workspace/actions/workflows/<file>/dispatches -f ref=main`.
**Never push while a release build (`build-rust.yml`) runs.**

## 5. The working loop

1. Plan approved (*Ready 2 Deploy*) → build only what it says (skill `build-feature`). Stuck → ask, don't redesign.
2. Change code → `node dev/tests/smoke.js` → `node dev/tests/contract/run.js` → commit (message says what, `Closes #n`, the attribution lines
   from CLAUDE.md / the system) → `git pull --rebase` → push.
3. Wait for `tests.yml`, `rust.yml`, `codeql.yml`, `rust-security.yml` on that commit. Red → read the job log, fix, push.
4. **Every change updates every document it touches, in the same piece of work, without being asked** (maintainer, 8 Dec 2026: "documentation should always be updated" — he must never have to ask for it). That means the documents for users (wiki or wiki-next, release notes, readme-next, GETTING-STARTED) **and** the ones for assistants (HANDOVER, AGENT-GUIDE, LAYOUT-AND-DESIGN, DESIGN, REQUIREMENTS, TRANSFER-CHECKLIST, `CLAUDE.md`, the skills, the plan's status line). Search all documents for what the change adds, changes or removes; work is not "done" before that, and the report to him says which documents were updated.
5. Every bug or improvement you find → a GitHub issue (labels bug / enhancement / security) — but don't set or remove labels
   on issues others opened without his OK.

## 6. Things that bite (learned the hard way)

- **New project setting** (like `dashboard:`): add it to `META_KEYS` in `pw-core/src/workspace.rs`, or it turns into a tab.
- **New storage type:** `STORES`, `layouts()`, `default_layout()`; stores without files → `count_items()` returns 0;
  `links.rs` ignores unknown stores (safe), check search/index if the new store has text.
- **project.yaml changes** must keep comments: use `yaml::update_mapping`, never rewrite the file.
- **Secrets:** `${secret:name}` → resolved only while a request runs (`ws.secrets_resolve`), never written to disk, masked in
  errors. In `.mcp.json` they become `${PW_SECRET_NAME}`.
- **Security:** server only on `127.0.0.1` with Host/Origin checks; every path through the safe-join helpers; app-private
  files (`.secrets.json`, `.ide-token`, `.app/`) are never listed or served. External programs: no shell strings, pass
  arguments as a list; turn off hooks/auto-features of tools you start (see `vcs.rs` for Git).
- **Where a feature saves** (since 1.0.3, §11): never write a folder name into the program. Ask for it: the feature's
  `folder:` (project.yaml wins over the definition; `.` is the project's own folder), for an MCP `mcp_results_folder`.
- **Built-in feature changed** (`version:` raised): existing projects keep the old one as `<key>_deprecated` until the user
  clicks "Use the new version". This keeping only sees the form `key:` with lines below it — **not `key: {}`**; such
  projects get the new version at once (known, in the 1.0.3 release notes as a step for the user).
- **Windows + Linux:** tests run on both. Paths with `\`, `python` vs `python3`, `.exe` names, line endings.
- **Tests run only against the Rust app:** `PW_SERVER_CMD`, `PW_MCP_CMD` and `PW_YAML_CMD` are required (no default).
- **Help inside the app** is built from `docs/wiki` at release time — move `docs/wiki-next/vX.Y.Z/` into `docs/wiki/` *before* the build.
- **`docs/wiki/` is published on every push** — pages for a version not out yet go to `docs/wiki-next/vX.Y.Z/`.
- **Never** touch, copy or commit a client's `data/` folder (there may be one in the repo folder, untracked — leave it).
- **The look is fixed.** Changing the app's layout while adding features happened once and was not OK.

## 7. CI workflows (`.github/workflows/`)

| File | What |
|---|---|
| `tests.yml` | `node dev/tests/smoke.js`: the screens' JavaScript has no syntax errors |
| `rust.yml` | builds Rust on Linux + Windows, Rust unit tests, contract tests + YAML corpus + screen tests (layouts, search, Editor, working together) against the Rust binaries — Chromium on Linux, Chromium + WebKit on Windows, WebKit on Linux in the job `screens-webkit` (Ubuntu 24.04: Playwright's WebKit libraries don't install on newer Ubuntu) |
| `rust-security.yml` | cargo-deny (vulnerabilities, licences, sources); on change and every Monday |
| `codeql.yml` | code scan on every push and weekly |
| `security.yml` | bundled JS libraries check |
| `build-rust.yml` | the release build (inputs `version`, `final`): sign, help pages, SHA256SUMS, publish |
| `wiki.yml` | publishes `docs/wiki` to the GitHub wiki; fills vote counts and bug lists |
| `plan-checks.yml` | runs a plan's checks (`dev/checks/`) on Windows + Linux |
| `rust-lock-update.yml`, `rust-vendor.yml`, `update-vendor.yml` | library updates (`update-vendor.yml`: Mermaid, highlight.js, and Monaco with the input `monaco`) |
| `duplicate-check.yml` | marks possible duplicate ideas / bugs |
| `signing-cert.yml` | certificate check |
| `ide-check.yml` | check of the old VS Code part. The VS Code tab is gone from the screens since 1.0.3; this workflow goes away together with the VS Code part inside the program (plan EDITOR, part 8, step 3 — still open) |

## 8. Words

| Word | Meaning |
|---|---|
| feature | a tab type, defined in `data/features/<key>.yaml` |
| built-in feature | one that comes with the app (`default/features/`) |
| store / layout | how a feature is saved / how it looks |
| plan | `docs/plans/<NAME>.md`, 8 parts, approved = *Ready 2 Deploy* |
| open version | the version new features go into; open for 5 workdays (Mon–Fri) from the first feature asked for it, then closed by itself (CLAUDE.md, 8 Dec 2026) |
| complete beta / test days | all features of a version built → 5 days of testing → release (CLAUDE.md) |
| urgent fix | a four-number version (1.0.1.1) for a serious bug or a security hole |
| fast track | at the maintainer's word a feature or a version skips the test days; a feature with no new version planned comes out as a four-number version on top of the latest release (CLAUDE.md, 8 Dec 2026) |
| hiccup | a small problem the maintainer decided is not a bug |
| security gate | Rust security check + CodeQL must be green before a release |

## 9. MCPs: how they work and how to add one (since 1.0.2)

**How it works.** An MCP is one YAML file in the MCP folder `data/mcp/` (plan `docs/plans/done/MCP-YAML.md`). The file says
how its MCP server is started or reached, what the LLM keeps in the project, and an example sentence. The file's name is
the name a project writes under its feature MCP (`mcp:` in `project.yaml`) and the name of the project folder for the
results. The app reads the files each time it needs them, so a new file is found without a new program or a restart.
`programs:` and the tick boxes under Manage → MCP (1.0.1) are gone.

| You want to … | Go to |
|---|---|
| see how the folder is read, and how `programs:` of old projects is moved | `app/crates/pw-core/src/mcps.rs` |
| see how a connection takes its information from a file (`.mcp.json`) | `write_mcp_json` in `app/crates/pw-core/src/items.rs` |
| see what the chat does with it (folder for the results, note to the LLM) | `mcp_notes` in `app/crates/pw-server/src/chat.rs` |
| see how a chat with any LLM other than Claude uses the MCPs (the app as MCP client, stdio and http) | `app/crates/pw-server/src/mcp_client.rs` (plan ANY-LLM, 1.0.4.1) |
| see the files that come with the app | `default/mcp/` (copied to `data/mcp/`; replaced only on a higher `version:`) |
| read what users are told | wiki pages `MCP`, `Feature-MCP`, `MCP-Add-your-own`, `MCP-<Name>` |

**Adding an MCP — the maintainer's rule (1 Dec 2026).** With the MCP folder an MCP needs three things: **the plan, the
YAML file and the documentation. After his approval it is done.** Nothing in the program changes.

1. **The plan** `docs/plans/<NAME>.md`, short, in the 8 parts (model: `HIGGSFIELD.md`). Part 3 says "not checked — no
   checks for MCPs". **Only two things are open questions for the maintainer:**
   - **Which MCP server?** Suggest one (the existing solution if possible). He needs this for the documentation and the
     how-to for the setup.
   - **Where are the results stored?** Normally the project folder named after the MCP, and what is kept there.

   Don't ask anything else: not whether the file comes with the app (it does), not the wording of sentences.
2. **The YAML file** `default/mcp/<name>.yaml`: `name`, then `transport: stdio` with `command`, `args`, `env`, or
   `transport: http` with `url`, `headers`; `keep`; `example`. A key goes in as `${secret:<name>}`. When a file that already
   went out changes, raise its `version:`.
3. **The documentation:** the wiki article `MCP-<Name>.md` in `docs/wiki-next/vX.Y.Z/`. It starts with *What you need*
   and holds **all requirements**: how to set it up and connect it, an example for the chat, what to do if it doesn't
   work. Add the MCP to the table on the wiki page `MCP`, to the sidebar and to Home, and one line to the release notes.
4. **No checks, no tests, no own beta.** Don't write a test for an MCP, and don't run plan checks for it. The tests in
   `dev/tests/contract/programs.test.js` test the folder itself, not single MCPs; a new file needs no change there.
   (The app's normal tests still run by themselves on GitHub when files change — nothing to do for that.)

A user who adds an MCP for himself only places a file in `data/mcp/` — see the wiki page `MCP-Add-your-own`.

**"Download default"** (plan `docs/plans/done/DOWNLOAD-DEFAULT.md`): the button in the MCP tab gets `default/mcp/*.yaml`
from the branch `main` of the repository on GitHub into the user's `data/mcp/`
(`app/crates/pw-server/src/defaults.rs`). So **a default MCP file on `main` reaches users right away**, before the next
release: put its wiki article online at the same time, and raise `version:` when you change a file that is already out.

## 10. Skills: the Skills folder (since 1.0.2)

**How it works.** A skill for more than one project is one folder in the Skills folder `data/skills/`, with its `SKILL.md`
(plan `docs/plans/done/SKILLS-FOLDER.md`). A project names the skills it uses: a name under `skills:` in `project.yaml`, or
"New skill" with that name. An LLM only finds a skill inside the project folder, so the app **copies** a named
skill into the project's Skills folder (`skills/<name>/` since 1.0.4.1, `.claude/skills/<name>/` in older projects; for Claude
CLI the app also keeps a marked copy in `.claude/skills/` — `mirror_skills_for_claude`, plan ANY-LLM) — that is the difference to the MCPs, where the app only writes one
line. Only the named skills are copied. No skills come with the app for now.

**The one rule that must never break:** the app replaces a skill in a project only when it is exactly what the app itself
put there — the empty start text of a new skill, or the last copy from the folder. The last copy is remembered in
`.from-skills-folder.json` next to it. Anything a person changed in the project (text, an added file) is the project's
own and is never overwritten.

| You want to … | Go to |
|---|---|
| see how the folder is read and when a skill is copied or left alone | `app/crates/pw-core/src/skills.rs` (`sync_skills`) |
| see where the app looks again (project set up, new skill, Skills tab, chat turn) | `sync_project` in `projects.rs`, `create_item` and `list_items` in `items.rs`, `chat.rs` |
| see the empty start text of a new skill | `skill_stub` in `app/crates/pw-core/src/items.rs` — when it changes, change `is_start_text` in `skills.rs` too |
| see the tests | `dev/tests/contract/skills-folder.test.js`, and the unit tests in `skills.rs` |
| read what users are told | wiki pages `Feature-Skills`, `Skills-Add-your-own` |

A user who adds a skill for himself only places a folder in `data/skills/` — see the wiki page `Skills-Add-your-own`.

**Default skills** don't exist yet. When the maintainer wants one, it goes into `default/skills/<name>/` (a folder
with its `SKILL.md`; `version:` in the first part of the `SKILL.md` when it changes later). "Download default" in the
Skills tab gets these folders from the branch `main` into the user's `data/skills/`
(`app/crates/pw-server/src/defaults.rs`). The app does **not** copy default skills at its start (not asked for) — ask
the maintainer before adding that.

## 11. Editor, folders and .gitignore (since 1.0.3)

**Editor** (plan `docs/plans/done/EDITOR.md`). The project page has a switch **Project / Files**. Files is the editor: the
project's file list on the left, Monaco (the editor part of VS Code) on the right, one or two files side by side, a
maximize button. It replaces the VS Code tab and the buttons "Open in VS Code".

| You want to … | Go to |
|---|---|
| change the editor screen | `app/public/editor.js` (state in `ED`; `renderEditor`; route `#/p/<slug>/_editor`, the old `_ide` leads there) |
| see where the switch is drawn | the project page in `app/public/app.js` (`pswitch`) |
| see its styles | the Editor rules at the end of `app/public/app.css` |
| update Monaco | workflow `update-vendor.yml` with the input `monaco`; files in `app/public/vendor/monaco/vs`, version in `dev/tools/vendor.json` (0.52.2) |
| see the test | `dev/tests/ui/editor.test.js` (real page, real Monaco; runs in `rust.yml`) |

The editor uses routes that were already there: `/api/fs/tree` and `/api/fs/file`. Monaco is loaded only when Files is
opened the first time. It shows nothing until a file is open, and it reports "Canceled" in the background now and then —
that is normal and is ignored in `editor.js`.

**Still in the program, unused:** the VS Code part (`app/crates/pw-server/src/ide.rs`, the routes `/api/ide…` and
`/api/fs/vscode`, `ide:` in `settings.yaml`, `.ide-token`, its test in `dev/tests/contract/services.test.js`, `ide-check.yml`,
the plan check `vscode`). Taking it out is step 3 of part 8 of the plan. Don't build on it.

**Folders** (plan `docs/plans/done/FOLDERS.md`). `folder:` under a feature in `project.yaml` says where it saves; several
features may name the same folder; `.` is the project's own folder. There are no special rules per feature.

| You want to … | Go to |
|---|---|
| see where an MCP saves its results | `mcp_results_folder` in `app/crates/pw-core/src/mcps.rs` (used by `pw-server/src/chat.rs`) |
| see where ComfyUI saves | `results_dir` in `app/crates/pw-server/src/comfyui.rs` |
| see Files and Scripts on the project's own folder | `default/features/files.yaml`, `scripts.yaml` (`folder: .`, `version: 2`) |
| see how a template is saved from such a project | `copy_root_filtered` in `app/crates/pw-core/src/projects.rs` (never `project.yaml`, hidden entries, chats) |
| see the tests | `dev/tests/contract/folders.test.js` |

**.gitignore** (plan `docs/plans/done/GITIGNORE.md`). Every new project gets one, written once: `write_project_gitignore`
and `PROJECT_GITIGNORE` in `app/crates/pw-core/src/workspace.rs`. Not when one is there, not for a project with
`location:`. It is never changed afterwards. Test: `dev/tests/contract/gitignore.test.js`.

**Dashboard blocks from the old Overview** (plan `docs/plans/done/DASHBOARD-OVERVIEW-BLOCKS.md`): `what: overview` with
`show: tiles / upcoming / open / recent`; saving in `set_dashboard` (`pw-core/src/projects.rs`), drawing in
`overviewPart` (`app/public/app.js`).

## 12. Working together (since 1.0.4)

Plan `docs/plans/done/WORKING-TOGETHER.md`; how far the build is stands in the table at the end of its part 8.

**The one rule:** no PC ever writes a file that another PC writes. A session writes only into
`<shared folder>/changes/<its own name>/`, small change files that it adds and never changes. The readable pages are built
on each PC's own disk from all change files, by fixed rules, so every PC ends with the same pages.

| You want to … | Go to |
|---|---|
| see the engine (change files, building pages, text / records / JSON / pictures, deleting, restart) | `app/crates/pw-core/src/together.rs` (`Session`, `poll`) |
| see its tests (two ways of sharing: one folder, and a stand-in for a sharing tool with late, mixed-up and half files) | `app/crates/pw-core/src/together_tests.rs`; more random runs: `PW_TOGETHER_RUNS=300 cargo test -p pw-core together` |
| see how the app uses it (`workspace.yaml`, where the pages are kept on the PC, the look every 2 seconds, taking over an old shared data folder, `GET /api/together`) | `app/crates/pw-server/src/together.rs`; test with real app servers: `dev/tests/contract/together.test.js` |
| see the editor part (typing saved by itself, the others' changes in the open file, the name label; only when it is on) | `together` and `putText` in `app/public/editor.js`; `merged`, `who` in `pw-server/src/together.rs`; screen test `dev/tests/ui/together.test.js` (two apps, runs on GitHub in `rust.yml`) |
| see the trial version the plan's check ran with (JavaScript, not the app) | `dev/checks/working-together-proto.js`, `working-together-check.js` |

**The core and the server can be built and tested without crates.io** (found on 8 Dec 2026): the branch `rust-vendor`
holds the crates of `pw-core` and `pw-server`. Check it out next to a copy of `app/Cargo.toml` with only these two
members and a `.cargo/config.toml` that points `crates-io` to that `vendor` folder; then `cargo test --offline -p pw-core
-p pw-server` works, and the contract tests run against the local `workspace-server` with `PW_SERVER_CMD`. Only the
desktop app (`pw-app`) still needs GitHub. A new crate needs the workflow *Rust vendor branch* first.

