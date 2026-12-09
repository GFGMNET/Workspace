# Requirements

This is every requirement for Project Workspace, in the order it was raised. It is kept up to date whenever a requirement is added, changed or done. The details live in the linked GitHub issues, and the design in [DESIGN.md](DESIGN.md).

**Status:** ✅ done · 🚧 in progress · 📋 planned · ❓ to decide · ❌ dropped


> **26 Nov 2026:** 1.0.0 released (Rust + Tauri). The old 0.x app (Electron/Node) is deprecated — no more 0.x releases.
## Core

| ID | Requirement | Status | Issue |
|---|---|---|---|
| R1 | A workspace to manage many projects: create projects and view them | ✅ v0.1 | |
| R2 | Projects can be very different: each project page is built from a YAML file (`project.yaml`) | ✅ v0.1 | |
| R3 | `project.yaml` says *which* features a project has; the workspace root says *what* each feature means (`features/*.yaml`) | ✅ v0.1 | |
| R4 | New feature types can be added later without code (YAML), in the app, by hand or by Claude | ✅ v0.1 | |
| R5 | No database: pure files, easy to copy and move | ✅ v0.1 | |
| R6 | Graphical interface | ✅ v0.1 | |
| R7 | Dark mode (light / dark / follow Windows) | ✅ v0.1 | |
| R9 | UI follows the accepted mockup | ✅ accepted 2026-11-16 | #2 |
| R8 | The original example YAML works as written (incl. typos `knowlege`, `skils` and shifted indentation) | ✅ (read leniently, with a warning) | #8 |
| R10 | Full YAML support (anchors, aliases, merge keys, several documents, …) | ✅ | #12 |

## Building blocks (feature types)

| ID | Requirement | Status | Issue |
|---|---|---|---|
| B1 | Wiki: Markdown pages with search | ✅ v0.1 | |
| B2 | Knowledge base | ✅ v0.1 | |
| B3 | Picture gallery | ✅ v0.1 | |
| B4 | Gallery sorting: by date (photo date), name, size; group by album, month, year | ✅ | #16 |
| B5 | Skills: `SKILL.md` files for agents | ✅ v0.1 | |
| B6 | MCP connections | ✅ v0.1 | |
| B7 | Kanban board | ✅ v0.1 | |
| B8 | Diagrams, written as Mermaid text | ✅ v0.1 | |
| B9 | Org chart | ✅ v0.1 | |
| B10 | Map: offline image with pins | ✅ v0.1 | |
| B11 | Calendar | ✅ v0.1 | |
| B12 | Chat window that uses Claude CLI | ✅ v0.1 · tested with the real CLI in the 1.0 beta | #9 |
| B13 | Chat permissions defined per project | ✅ v0.1 | |
| B18 | Chat keeps working when you go to another page; Stop stops it; *Always allow* counts at once | ✅ | #70, #71 |
| B14 | Tables, lists, cards for records; files | ✅ v0.1 | |
| B15 | Scripts: create scripts inside a project with a code editor | ✅ | #23 |
| B16 | GitHub issues of a repository as a feature (`issue`, github.com or Forgejo (B23); repo in any case or as an address) | ✅ | #28, #83, #84 |
| B17 | Ticket: GLPI 11 tickets of a project — category = project name (created when missing); read, create, edit text, state, follow-ups, solution (osTicket dropped) (plan: [plans/TICKETSYSTEM.md](plans/TICKETSYSTEM.md)) | ✅ built and tested (2026-11-20); release with 1.0 | #59 |
| B18 | Choose per project which tabs are shown (`hide_tabs:` in project.yaml); project.yaml opened from the gear menu | ✅ in 1.0 | #87, #89 |
| B19 | Two layouts to switch between: menu left, or menu on top with the projects in a drop-down and the features on the left (collapsible); one toggle button each for the layout and for light / dark / auto; menu left with more than 4 projects shows them in a drop-down | ✅ in 1.0 | #90, #101, #102 |
| B20 | ComfyUI tab (no Claude): workflows, prompt boxes found by the app, run, results in the project and the Gallery (video and audio too) | ✅ 1.0.1 — docs/plans/COMFYUI.md | #93 |
| B21 | Chat with LM Studio (`engine: lmstudio`, url, model): local model, same rights as Claude, no Claude CLI needed | ✅ 1.0.1 — docs/plans/LMSTUDIO.md | #94 |
| B22 | Help & wiki inside the app (page + panel beside each tab), works without internet | ✅ 1.0.1 — docs/plans/HELP.md | #95 |
| B23 | Self-hosted bug tracker: Forgejo in the issues feature (`engine: forgejo`, url, token as secret) | ✅ 1.0.1 — docs/plans/FORGEJO.md | #96 |
| B24 | Built-in features: restore deleted ones (tick which), `version:` in the feature file, update keeps the old one as "(deprecated)", "Use the new version" per tab | ✅ 1.0.1 — docs/plans/BUILTIN.md | #100 |
| B25 | MCPs per program, switched on per project with `programs:` — Blender, Unity, Unreal Engine, Godot, OpenSCAD, FreeCAD (1.0.1); each with its wiki article, results saved in the project | ✅ 1.0.1 — docs/plans/ | #109–#114 |
| B25a | MCPs from YAML files: one file per MCP in `data/mcp/`, a new file is a new MCP without an update of the app; a project names the MCPs it uses under its feature MCP; the six of 1.0.1 come as files; `programs:` and the tick boxes under Manage → MCP are gone (old projects are moved by themselves) | ✅ 1.0.2 — docs/plans/MCP-YAML.md | #128 |
| B25b | MCP for Higgsfield (images and videos; Higgsfield's own MCP server, sign-in with the Higgsfield account): a file in the MCP folder and its wiki article | ✅ 1.0.2 — docs/plans/HIGGSFIELD.md | |
| B25c | Skills from the Skills folder: one folder per skill in `data/skills/` (with its `SKILL.md`), a new folder is a new skill without an update of the app; a project that names a skill gets a copy in `.claude/skills/`; a change in the folder arrives in the project unless the skill was changed there; no skills come with the app | ✅ 1.0.2 — docs/plans/SKILLS-FOLDER.md | #129 |
| B25d | "Download default": a button in the MCP tab and in the Skills tab gets the default MCPs and skills from the repository on GitHub into `data/mcp/` and `data/skills/` (missing ones are added, one that is there only on a higher `version:`); nothing for features | ✅ 1.0.2 — docs/plans/DOWNLOAD-DEFAULT.md | #130 |
| B26 | Dashboard on the Overview: blocks per project (what + number or list + simple filter) | ✅ 1.0.1 — docs/plans/DASHBOARD.md | #115 |
| B26a | Dashboard: the four parts of the old Overview (Tiles, Coming up, Open tasks, Recently changed) are blocks to add, as they were; the old dashboard below is removed | ✅ 1.0.3 (8 Dec 2026) — docs/plans/DASHBOARD-OVERVIEW-BLOCKS.md | |
| B27 | Feature requests from users | ❓ paused for a review (2026-11-23) | |
| B28 | More layouts for text features: journal, book (ebook, full screen), notes (sticky notes), board, table (edit in place), blog | ✅ 1.0.1 — docs/plans/LAYOUTS.md | #116 |
| B29 | Skills from the internet: paste a link (skills.rest, skills.sh, GitHub), see the info, install at your own risk | 💤 later (2026-11-25) — checked OK, not planned yet | |

## Working with projects

| ID | Requirement | Status | Issue |
|---|---|---|---|
| B30 | Folders: the project says where a feature or an MCP saves (`folder:` in project.yaml); the same folder is shared; Files and Scripts use the project's own folder | ✅ 1.0.3 (8 Dec 2026) — docs/plans/FOLDERS.md | |
| B31 | A `.gitignore` in every new project (blank, from a template, example projects): chats, deleted items, the Version Control copy and personal Claude settings stay out of Git; never changed afterwards | ✅ 1.0.3 (8 Dec 2026) — docs/plans/GITIGNORE.md | #124 |
| B32 | Editor: Monaco (the editor part of VS Code) packed into the app replaces the VS Code tab — switch Project / Files, file list and editor, maximize, two files side by side; the buttons "Open in VS Code" are gone | ✅ 1.0.3 (8 Dec 2026) — docs/plans/EDITOR.md | |
| B33 | Working together: several people in the same project at the same time, and in the same file at the same time with both changes kept; any way of sharing the folder; a YAML file with the program says where the data folder is without notifications and without the user troubleshooting the shared medium; a person who has a file open sees the others' changes appear while they work and who makes them (8 functions in the plan, 1 of them proposed by Claude; the risks are rated by the maintainer) | ✅ 1.0.4 (8 Dec 2026); old change files are not tidied up yet — docs/plans/WORKING-TOGETHER.md | #122 |
| B34 | Chat: OpenRouter as a third engine next to Claude and LM Studio; the key is stored as a secret like the Ticket system's tokens | ❓ plan draft (9 Dec 2026), both functions checked OK against the real OpenRouter (trial version); waits for Ready 2 Deploy — docs/plans/CHAT-OPENROUTER.md | |
| B35 | Screens in Rust: the app's own screens are written in Rust instead of JavaScript (one language); the Editor, Mermaid and highlight.js stay | ❓ plan draft (9 Dec 2026), no open points, 1 risk rated major by him (to be solved before any release), nothing checked — docs/plans/SCREENS-IN-RUST.md (#136) | |
| W1 | Project overview page (counts, coming up, open tasks, recent changes) | ✅ — from 1.0.3 as blocks of the dashboard (B26a) | #18 |
| W2 | Paste and drop pictures into wiki pages | ✅ | #20 |
| W3 | Links between features + "mentioned in" | ✅ | #19 |
| W4 | Explorer to view all files of the projects (and the whole workspace) | ✅ | #22 |
| W5 | Open projects and files in VS Code | ✅ until 1.0.2 — taken out in 1.0.3 (B32) | #21 |
| W6 | Full VS Code inside the app (browser VS Code via `code serve-web`, or code-server / OpenVSCode Server) | ✅ until 1.0.2 — replaced by the Editor in 1.0.3 (B32) | #24 |
| W6b | VS Code tab: focused layout with just explorer and editor | ❌ dropped with the VS Code tab (B32) | #62 |
| W6c | VS Code tab opens the editor by itself (no button), shows "VS Code is starting…", only the editor; "VS Code is not installed" with download link — plan [plans/VSCODE.md](plans/VSCODE.md); starts reliably (no black window, no "port in use", #104) | ✅ built and tested; release with 1.0 (moved from 1.0.1, maintainer's decision 2026-11-24) | |
| W6a | VS Code tab must work without changing browser settings (served through the app's own address) | ✅ checked on a runner (Chromium + Electron) · to re-test on Windows | #30, #33, #34, #57 |
| W7 | Collapsible left sidebar | ✅ | #15 |
| W8 | Rename and archive projects in the app; delete = delete the project folder | ✅ | #11 |
| W9 | Answer chat permission prompts inline | ✅ | #10 |
| W10 | Version history with git inside the app | ❌ not wanted: git is only for developing the tool | |
| W11 | A project can live in an existing folder (`location:`), e.g. a git clone | ✅ | #27 |
| W12 | Manage this workspace itself as a project (example *Workspace (development)*) | ✅ | #29 |
| W13 | Secrets: API keys and passwords kept encrypted, used by name (`${secret:name}`) | ✅ | #38 |
| W14 | Project templates: save a project (with or without content), start new projects from it | ✅ | #39 |
| W15 | Everything due in all projects on the home page; reminders, tray icon, start with Windows (desktop app) | ✅ | #40 |
| W16 | Backup of the data folder | ❌ not built: documented in the wiki (*Backup*) | |
| W18 | Versions: Git or SVN per project, local, on a share or an own server (set by IP address and port), no GitHub needed (plan: [plans/VERSION-CONTROL.md](plans/VERSION-CONTROL.md)) | ✅ 1.0.1 (read only) | #60 |
| W19 | Project header: tabs that don't fit go into *More*; *Manage* is a gear icon (folder path, Claude CLI command, VS Code inside) | ✅ | #68, #69 |
| W17 | Import / export | ❌ not built: files are copied in and out, documented in the wiki (*Import and Export*) | |

## Delivery and operations

| ID | Requirement | Status | Issue |
|---|---|---|---|
| D1 | Connect via Claude CLI and different MCP servers | ✅ v0.1 | |
| D2 | Runs like a real application, nothing to install (portable `ProjectWorkspace.exe`, desktop app since v0.6) | ✅ built · to test on Windows | #1 |
| D3 | The .exe is built automatically by GitHub (workflow *Build Windows app*, by hand or with every release) | ✅ | #1 |
| D4 | The git repository is only for developing the tool; live installations never use git and update by downloading a new version | ✅ | #17 |
| D5 | Client data is kept separate from the program, so updates never overwrite it | ✅ | #17 |
| D6 | `start.bat` must not open the browser before the app is ready | ✅ | #14 |
| D7 | Track improvements and bugs as GitHub issues | ✅ ongoing | |
| D8 | The design document lives in the repo so anyone can rebuild the tool | ✅ | [DESIGN.md](DESIGN.md) |
| D9 | Requirements tracked in this file | ✅ ongoing | |
| D10 | Licence for the repository: MIT | ✅ | #13 |
| D11 | Getting started guide | ✅ | #25 · [GETTING-STARTED.md](GETTING-STARTED.md) |
| D12 | Wiki on the GitHub page (generated from `docs/`, published by a GitHub Action) | ✅ · first page must be created once on GitHub | #25 |
| D13 | The app checks GitHub once a week for a new version and asks the user to update (release notes, *Update now / Later / Skip*) | ✅ | #26 |
| D14 | New versions are published as GitHub releases by a GitHub Action when a version tag is pushed | ✅ | #26 |
| D15 | Wiki: a details page per feature with all its options | ✅ | |
| D16 | Link to the wiki inside the app (sidebar, Help on every feature) | ✅ | |
| D17 | Linux variant in every release (x64 and arm64, nothing to install) | ✅ 0.x · 1.0: Linux x64 only (no arm64, #64) | #32 |
| D18 | The app restarts by itself after an update | ✅ | #35 |
| D19 | Desktop app in its own window instead of the browser (Electron, Windows and Linux) | ✅ v0.6.0 · to test on Windows | #36 |
| D20 | Security: weekly check of Electron and bundled libraries, automatic security releases, CodeQL, Dependabot, SECURITY.md | ✅ | |
| D21 | Version 1.0: core in Rust with Tauri, no bundled browser engine (fewer CVEs) — plan: [MIGRATION-RUST.md](MIGRATION-RUST.md) | ✅ 1.0.0 released 2026-11-26 (0.6.3 moves 0.x users over) | #41, #49–#55 |
| D23 | Platforms of 1.0: Windows 11 x64 and Linux x64 (no Windows 10, no arm64, no macOS); Linux needs glibc 2.39+ (Ubuntu 24.04, Debian 13, Fedora 40 …, list in the FAQ) | ✅ decided 2026-11-18 · glibc noted 2026-11-25 | #73, #64, #56 |
| D22 | Trusted releases: account protection, signing with the project's own certificate (plan: [plans/SIGNING.md](plans/SIGNING.md); history: [plans/RELEASE-TRUST.md](plans/RELEASE-TRUST.md)), updater checks | ✅ account protection, build attestations, own certificate (signed since 0.9.1, in 1.0.0) | #49, #31 |
| D24 | Urgent fix versions with four numbers (1.0.0.1, 1.0.1.1); the update check compares all four; betas for 1.0.1 were to be 0.9.2.N (1.0.1 came without a beta) | ✅ decided 2026-11-25 · fixed in 1.0 | #123 |
| D25 | Vote for features: wiki page with 👍/👎 per idea (issues with label `vote` by the maintainer), counts filled in daily | ✅ 2026-11-25 | #118, #122 |
| D26 | Form *New idea* for users (short name, what, why, checked the list) → label `idea` | ✅ 2026-11-25 | |
| D27 | Wiki lists filled in daily: Known bugs, Known hiccups, Known security issues | ✅ 2026-11-25 | |
| D29 | Fast track: at the maintainer's word a feature or a version skips the test days; a closed version gets nothing new except security patches and fixes for bugs of its test days; a fast-track feature with no new version planned comes out as a four-number version (1.0.3.1) | ✅ decided 2026-12-08 (a rule, nothing to build) | |
| D30 | A version is open for 5 workdays (Monday to Friday) from the first feature asked for it, then it is closed by itself | ✅ decided 2026-12-08 (a rule, nothing to build) | |
| D28 | Workflows as flowcharts (issues, ideas, feature, MCP, release, bug, urgent fix, pull request, security) | 🔄 the maintainer makes them himself (2026-11-25) | |

## Open questions
