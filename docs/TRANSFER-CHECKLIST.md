# Moving the project to another assistant: checklist

State 26 Nov 2026; the parts on plan checks, branches and milestones were updated on 8 Dec 2026, and the whole list was gone through on 9 Dec 2026, the day the maintainer left Claude (its subscription ended). Where things stand today: `docs/HANDOVER.md`. Everything an assistant needs is in the repository; this list covers what is **not** in the code.

## A. Only the maintainer can do these

| # | What | How | Done? |
|---|---|---|---|
| 1 | Give the new assistant **access to the GitHub repository** `GFGMNET/Workspace`: read and push code, run workflows (Actions), read and write issues | in the new tool's GitHub connection / token | |
| 2 | Tell it to **read `AGENTS.md` first**. Many tools read `AGENTS.md` by themselves (e.g. Codex, Cursor). Some read another file name (Gemini CLI: `GEMINI.md`; GitHub Copilot: `.github/copilot-instructions.md`) — then that file needs one line: "Read AGENTS.md first." | first message to the new assistant | |
| 3 | **Claude's access** to the repository stays until you remove it (GitHub → Settings → Applications / Integrations, and the GitHub connection in Claude). Your choice. | GitHub settings | |
| 4 | The two **release texts** on GitHub (v1.0.1 links, v0.6.3 "deprecated") — see [FORGOTTEN-2026-11-26.md](FORGOTTEN-2026-11-26.md) points 1–2 | GitHub → Releases → Edit | |
| 5 | Answer the open points in [NOT-REQUESTED-2026-11-26.md](NOT-REQUESTED-2026-11-26.md) (keep / undo) | with the new assistant | |
| 6 | **Delete the OpenRouter key** you made on 9 Dec 2026 at OpenRouter (it was valid for one hour and is used up), and, if you like, the repository secret `OPENROUTER_KEY` (GitHub → Settings → Secrets and variables → Actions). A later run of that check needs a new key from you. | OpenRouter / GitHub settings | |
| 7 | **Scheduled tasks:** Claude set a one-time task in its cloud for release days. None is active now, and they end with Claude. Ask the new assistant how it reminds itself — or tell it yourself when a version closes (no version is open at the moment). | first talk with the new assistant | |

## B. For the new assistant: things that are not obvious

**Read order:** `AGENTS.md` → `CLAUDE.md` → `docs/HANDOVER.md` → `docs/NOT-REQUESTED-2026-11-26.md` →
`docs/FORGOTTEN-2026-11-26.md` → `docs/AGENT-GUIDE.md` → `docs/LAYOUT-AND-DESIGN.md` → `docs/SKILLS.md`.

### CLAUDE.md is current

Until 8 Dec 2026 CLAUDE.md still held the old timeline of 26–27 Nov. The maintainer allowed updating it on 8 Dec 2026;
it now says what really happened and is kept current with every change.

### Things named after Claude that apply to you

- **`CLAUDE.md`** holds the maintainer's rules and decisions. It is named for Claude but applies to **any** assistant.
- **`.claude/skills/*/SKILL.md`** are step lists (release, security gate, …). Claude loads them by itself; you read them
  yourself before the job — overview in `docs/SKILLS.md`.
- **Commit attribution:** Claude's commits end with "Co-Authored-By: Claude …" lines. Use your own tool's lines, or ask the
  maintainer what he wants.
- **"Claude's work environment"** in the docs (no crates.io, no GraphQL, releases only by workflow) describes Claude's limits.
  Check what applies to you. If you **can** build Rust locally: `cd rust && cargo build --release --locked` (Linux also needs
  the WebKitGTK 4.1 development packages); otherwise push and let `rust.yml` build.
- **Not to remove:** the app itself works with Claude CLI (the Chat tab, skills, MCP, the workspace MCP server). That is a
  feature of the product, not the assistant. Don't remove it because you are another model.

### The maintainer

- He writes in English (often quickly, with typos) and lives in Germany (time zone Europe/Berlin). Answer in plain, short English.
- He tests betas himself on his Windows PC, with testers of his own.
- He is upset when things are done that he didn't ask for, and when things are forgotten. Before you say "done", check
  it yourself against the facts (files, GitHub) — don't leave the checking to him.

### Running a plan's checks

`gh api -X POST repos/GFGMNET/Workspace/actions/workflows/plan-checks.yml/dispatches -f ref=main -f 'inputs[plan]=<name>'`
— names: all, git-svn, vscode, signing, glpi, dashboard, comfyui, lmstudio, help, forgejo, builtin, layouts, skills, opengame,
mcp-yaml, skills-folder, dashboard-overview-blocks, gitignore, folders, editor, working-together (a trial version of the solution, not the app), chat-openrouter (not part of `all`; needs the repository secret `OPENROUTER_KEY` with a valid key and, until the feature is built, `-f ref=check/chat-openrouter` instead of `ref=main`). (`vscode` checks the old VS Code tab, which the
Editor replaced in 1.0.3.)
The scripts are in `docs/plans/checks/`. A new plan gets its own check and a new name in that workflow.

### Example projects

`app/starter/examples/` (home-lab, test, test-2, workspace-dev) are added when a user clicks *Add the example projects*.
*workspace-dev* uses `location: "{install}"` — the app managing its own folder.

### GitHub things you will see

| What | What it is | What to do |
|---|---|---|
| Repository secrets `GLPI_TOKEN`, `GLPI_APP_TOKEN` | used only by `plan-checks.yml` for the GLPI check against the maintainer's test server (`https://ticket.bbdi42.de`, user *Hermes*) | nothing; you can't read them, only use them in that workflow |
| Branch `rust-vendor` | made by `rust-vendor.yml`: the Rust crates, so an environment without crates.io can build offline | keep; run the workflow again when crates change |
| Repository secret `OPENROUTER_KEY` | set by the maintainer on 9 Dec 2026 for the OpenRouter check (now function 1 of plan Any LLM, `docs/plans/ANY-LLM.md`); the key behind it was valid for one hour | nothing; ask him for a new key before running that check again. Never write a key into a file, a log or a message |
| Branch `check/chat-openrouter` | **not in `main`:** the trial of a chat connection with URL, model and token (`rust/crates/pw-server/src/chat.rs`, `rust/crates/pw-core/src/workspace.rs`), which the check of 9 Dec 2026 ran against; that check is function 1 of plan Any LLM | **keep** until plan Any LLM is built |
| Branch `rust-lock-update` | made by `rust-lock-update.yml`: a new `rust/Cargo.lock` to take over into `main` | keep; it is overwritten each run |
| Branches `check/dashboard-meta`, `check/dashboard-overview-blocks`, `check/gitignore`, `check/folders`, `check/editor`, `check/mcp-yaml`, `fix/update-helper`, `plans-pending`, `ticket-1.0`, `vscode-1.0.0.5`, `dependabot/github_actions/actions/upload-artifact-7`, `dependabot/github_actions/actions/setup-python-7` | old work branches; their work is already in `main` (or, for the Dependabot one, the pull request is closed) | **don't delete without the maintainer's OK** — ask if he wants them cleaned up |
| Milestones `1.0.3` … `1.0.5` | empty (GitHub shows them as closed) | no version is open; the next one will be 1.0.5 (1.0.4 came out on 8 Dec 2026) |
| Labels | `bug`, `hiccup`, `security`, `security-check`, `enhancement`, `vote`, `idea`, `possible-duplicate`, `documentation`, … | only the maintainer sets `bug` / `hiccup`; never add or remove labels on his issues without his OK |
| Workflow charts `docs/workflow_*.md` | his own | never change |

### Local only (not in Git)

A working copy may contain `data/` (a client's data — **never touch, copy or commit**), `build/`, `.workspace/`, `.mcp.json`.
They are not part of the project.
