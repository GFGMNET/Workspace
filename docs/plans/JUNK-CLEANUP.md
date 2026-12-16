# Plan: Clean up old junk

**Draft** (16 Dec 2026).

**Depends on plans REPO-STRUCTURE, RUST-COMPLETE and SKILL-CATALOG:** built only after all three are done; all paths
below are the new ones.

## 1) Name

Clean up old junk

## 2) Planned release version

Not set.

## 3) Feasible? Checked per function, with the result

One check: every file in Git is searched for the names of the removed files and parts, then everything is built and
tested on GitHub (Windows and Linux). Not run yet — checks run only at the maintainer's word.

- A. Everything not required any more is gone and nothing points to it — **not checked**

Checked: 0 · Failed: 0 · Unchecked: 1

## 4) Description

The maintainer, 16 Dec 2026: delete the old stuff that is not required any more. Checks of plans are kept; all other
old stuff goes.

Goes:

| # | What | Where |
|---|---|---|
| 1 | The unused VS Code part, if still there | `app/crates/pw-server/src/ide.rs`, `ide:` in `settings.yaml`, `.ide-token`, `.github/workflows/ide-check.yml` |
| 2 | Pictures of released plans | `docs/plans/img/` |
| 3 | Takeover code for old versions | the 0.x secrets key (`electron_key`, `app/crates/pw-core/src/secrets.rs`); moving `programs:` of old projects (`app/crates/pw-core/src/mcps.rs`) |
| 4 | History and handover documents | `docs/MIGRATION-RUST.md`, `docs/TRANSFER-CHECKLIST.md`, `docs/NOT-REQUESTED-2026-11-26.md`, `docs/FORGOTTEN-2026-11-26.md`, history parts of `CLAUDE.md` and `docs/HANDOVER.md`, release notes of 0.x |
| 5 | Folders for the next release that hold nothing new | `docs/readme-next/`, `docs/wiki-next/` |
| 6 | Example projects with test content | `examples/test/`, `examples/test-2/` |
| 7 | On GitHub | empty milestones 1.0.3–1.0.5, stale issue #132 |

Stays: the checks of plans (`dev/checks/`), his workflow charts `docs/workflow_*.md`.

## 5) Open points, only about this feature

None.

## 6) Decisions, only about this feature

| id | decision |
|---|---|
| 1 | Everything not required any more is deleted, after all other plans (16 Dec 2026). |
| 2 | Checks of plans are kept (16 Dec 2026). |

## 7) Risks

None.

## 8) Detail workflow

For an LLM, step by step. Work on `main` only.

1. **Remove** everything in the table of part 4.
2. **Docs:** update every document that names a removed file or part.
3. **The check** of part 3, at his word.
