# Plan: Clean repository structure

**Ready 2 Deploy** (the maintainer, 16 Dec 2026) — built on `main` on 16 Dec 2026; no version and no release planned for it yet.

## 1) Name

Clean repository structure

## 2) Planned release version

Not set.

## 3) Feasible? Checked per function, with the result

One check for all functions (the maintainer, 16 Dec 2026): **every file in Git is checked, every old path is changed,
then everything is built and tested** — on GitHub, Windows and Linux. The new structure was in
`docs/plans/checks/repo-structure.patch` (removed when it was built); the workflow *Plan checks* (plan = repo-structure)
applied it on the machine and ran the check `dev/checks/repo-structure-check.js` and everything else.
Run 49751885852 (16 Dec 2026), Windows and Linux: **all green**.

- A. The repository has the new structure — **OK** (no old path in the 582 files of Git; every `paths:` filter of the workflows names a folder that exists; new folders there, old ones gone)
- B. Every folder path is written once in the code — **OK** (`app/crates/pw-core/src/paths.rs`, `dev/tests/paths.js`; one exception: the signing fingerprint is read by `include_str!` in `updater.rs`, which only takes a written path)
- C. The old Node server is gone; all tests run against the Rust app — **OK** (Rust unit tests; screens' syntax; YAML corpus 33/33; contract tests 105/105; screen tests 134 steps in Chromium + WebKit; desktop app starts; signing; the download package built like `build-rust.yml`, started from its own folder; the lock, vendor and cargo-deny helpers from `app/`)

Checked: 3 · Failed: 0 · Unchecked: 0

Found while checking: five paths a text search for the old folder names did not find (the signing fingerprint in
`updater.rs`, `build-wiki.js`, `build-highlight.js`, `gitignore-check.js`, `working-together-check.js` — written as
`'..'` steps); the builds and tests found them, they are in the patch. The working-together screen test fails in WebKit
(Linux) — on `main` it runs only in Chromium, so it ran the same way here.

## 4) Description

The maintainer, 16 Dec 2026: the repository is messy (test, tests, tools …) and names are unclear (`starter` instead of
`default`). Everything for tests and tools belongs in one folder; the defaults and the examples belong on the first level.
The technical side is simple: a change of files and paths only. The risk is high.

New structure:

```
app/        Rust program + screens
default/    features, mcp, skills
examples/   example projects
dev/        tests, checks, tools, signing
docs/       only documents
README.md  LICENSE  SECURITY.md  AGENTS.md  CLAUDE.md
```

What moves where:

| Old | New |
|---|---|
| `rust/` (Cargo.toml, Cargo.lock, deny.toml, crates/) | `app/` (`app/Cargo.toml`, `app/crates/…`) |
| `app/public/` | stays `app/public/` |
| `app/starter/features/`, `mcp/`, `skills/` | `default/features/`, `default/mcp/`, `default/skills/` |
| `app/starter/examples/` | `examples/` |
| `tests/` | `dev/tests/` |
| `app/test/smoke.js` | `dev/tests/smoke.js` |
| `docs/plans/checks/` | `dev/checks/` |
| `tools/` | `dev/tools/` |
| `signing/` | `dev/signing/` |
| `CODE-SIGNING-POLICY.md` | `docs/CODE-SIGNING-POLICY.md` |
| `app/server.js`, `app/lib/`, `app/mcp.js`, `package.json` | removed |

## 5) Open points, only about this feature

None.

## 6) Decisions, only about this feature

| id | decision |
|---|---|
| 1 | The structure and the moves in part 4 (16 Dec 2026). |
| 2 | `starter` is renamed `default` (16 Dec 2026). |
| 3 | The old Node server is removed (16 Dec 2026). |
| 4 | Rust unit tests stay inside the Rust code (16 Dec 2026). |
| 5 | Every folder path is written once in the code and used from there, so nothing is hidden in pieces (16 Dec 2026). |
| 6 | The check: every file in Git is checked and every old path changed; then build and test everything (16 Dec 2026). |
| 7 | Not cared about: forks, users' copies of the example `workspace-dev`, installed apps that load "Download default" from the old place (16 Dec 2026). |

## 7) Risks

The maintainer rates each one (1 major, 2 normal, 3 minor).

| # | Risk | Rating |
|---|---|---|
| 1 | An old path is not found and stays; the part that uses it breaks. | |
| 2 | A workflow's `paths:` filter keeps an old folder: the workflow no longer starts, without any error — tests or the security check stop running unseen. | |

## 8) Detail workflow

For an LLM, step by step. Each step ends with its own "done when". Technical choices are the assistant's (marked *chosen*).
Work on `main` only, no branches. Don't push while a release build runs.

**Step 1 — List every file that names an old path.**
Search all files in Git (`git ls-files`, hidden folders `.github/` and `.claude/` included) for:
- the old paths as text: `rust/`, `app/starter`, `starter`, `tests/`, `app/test`, `docs/plans/checks`, `tools/`, `signing/`,
  `CODE-SIGNING-POLICY`, `app/server.js`, `app/lib`, `app/mcp.js`, `package.json`, `npm test`, `npm run`;
- paths built in pieces in code: `join("app")`, `join("starter")`, `join("rust")`, `join("tests")`, `join("tools")`,
  `join("signing")`, `'..'` chains in JavaScript, paths inside `include_str!` in Rust, `working-directory:`, `paths:`.
Not changed: `docs/releases/`, `docs/plans/done/`, `docs/MIGRATION-RUST.md`, `docs/workflow_*.md` (history and his own).
Done when: the list is written down, file by file.

**Step 2 — One place for every folder path.**
- Rust: a new module `app/crates/pw-core/src/paths.rs` with one constant per folder inside the installed program
  (screens `app/public`, help `app/help`, defaults `default`, examples `examples`, wiki `docs/wiki`, screenshots
  `docs/screenshots`); `workspace.rs` (`starter_dir`), `builtin.rs`, `help.rs`, `updater.rs`, `defaults.rs` (the
  repository paths `default/mcp`, `default/skills`) use only these constants.
- Tests: one file `dev/tests/paths.js` with the repository paths; every test and check takes its paths from there.
- The one exception: the path of the signing fingerprint stays written in `updater.rs`, because `include_str!` only
  takes a path written out in full.
Done when: a search for `join("app")`, `join("starter")` and the folder names in `"…"` finds them only in these two files.

**Step 3 — Move the folders** as in the table of part 4, with `git mv` (keeps the history). Delete the old Node server.
Done when: `git status` shows only moves, the deleted files and the changed files of step 2.

**Step 4 — Change every path from the list of step 1.** In particular:
- workflows: `working-directory`, `paths:` filters, copy lines in `build-rust.yml` (the package gets `app/public`, `app/help`,
  `default/`, `examples/`, `docs/`), the branches `rust-vendor` and `rust-lock-update` (`rust-vendor.yml`,
  `rust-lock-update.yml`), `dependabot.yml`, `codeql.yml` (`paths-ignore`), `plan-checks.yml`;
- the Rust workspace in `app/Cargo.toml`; `.gitignore` (`app/target/`), `.gitattributes`;
- without the Node server (*chosen*): the jobs of `tests.yml` that need a server run in `rust.yml` against the Rust
  binaries; `PW_SERVER_CMD`, `PW_MCP_CMD`, `PW_YAML_CMD` are required (no Node default); `ide-check.yml` and
  `update-vendor.yml` start the Rust server; `smoke.js` keeps only the check of the screens' JavaScript; the YAML tools that
  need the old Node YAML library (`yaml-cli.js`, `yaml-golden.js`, `vendor-yaml.js`) are removed, the golden files stay;
- the commands in the docs: `npm test` / `npm run …` become the direct `node dev/tests/…` calls.
Done when: the search of step 1 finds nothing outside the files that are not changed.

**Step 5 — Docs.** Every document that names a moved file: CLAUDE.md, AGENTS.md, README.md, `docs/readme-next/`,
DESIGN, AGENT-GUIDE (§3, §4, §7, §12), LAYOUT-AND-DESIGN, HANDOVER, TRANSFER-CHECKLIST, SKILLS, the skills in
`.claude/skills/`, the wiki (`Signing-certificate`, `MCP-Add-your-own`, `Skills-Add-your-own`, …).
Done when: the search of step 1 finds nothing in these documents.

**Step 6 — The check** (decision 6), at his word: push to `main`; on Windows and Linux green: `rust.yml`, `tests.yml`,
`rust-security.yml`, `codeql.yml`; run `rust-vendor.yml` and `rust-lock-update.yml` once and see they finish; build the
download package without publishing and see it holds `workspace-server`, `app/public`, `default/`, `examples/`,
`app/help/`. Against risk 2: each workflow is seen starting on the push.
Done when: all of it is green; the report lists every workflow run.
