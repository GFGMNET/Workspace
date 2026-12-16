---
name: release
description: Use this when asked to publish a new version of Workspace (1.0 and later, Rust + Tauri), a beta, an urgent fix version or a fast-track version.
---

# Release a version of Workspace (1.0 and later)

Installed apps check GitHub Releases once a week and offer the update. Never put anything from a client's `data/` folder
into the repository or a zip. **No release without the maintainer's OK** (betas excepted). The rules for *when* a version is
released are in `CLAUDE.md` (complete beta → 5 test days → release); follow them, don't change them.

**Fast track** (decided by the maintainer on 8 Dec 2026): only when he says a feature or a version is fast track. The test
period is skipped — nothing else: the plan is Ready 2 Deploy, steps 1 to 3 below (tests, security gate, documents) are done
and he gives the OK. A closed version gets nothing new (only security patches and fixes for bugs found in its test days); a
fast-track feature with no new version planned is released on top of the latest release with a four-number version.

When he asks for a fast track, answer first with these three things — short, clean text, nothing else:

1. Ask: for which date and time?
2. The changes of the release, in short.
3. The risks of every feature that goes into it, summed up (part 7 of its plan, with his ratings).

## Version numbers

- Normal versions: `1.0.1`, `1.0.2`, … · urgent fixes and fast-track features: four numbers, the next free one (`1.0.3.1`, then `1.0.3.2`) · betas for the next version (pre-releases,
  never offered to installed apps): ask which numbering the maintainer wants (for 1.0.1 `0.9.2.N` was planned, but 1.0.1 was released without a beta; the betas of 1.0.2 were `0.9.3.N`, those of 1.0.3 `0.9.4.N`).
- The version comes from the workflow input, not from a file (`app/Cargo.toml` stays as it is; changing it would also
  need a new `Cargo.lock`).

## Steps

1. `main` is clean; `node dev/tests/smoke.js` passes; the latest `tests.yml` and `rust.yml` runs on `main` are green (Windows + Linux).
2. **Security gate** (skill `security-gate`): Rust security check and CodeQL green. Never release with a red one.
3. **Go through every document** (decided by the maintainer on 8 Dec 2026; the last check before every release, not optional. The documents are updated with every change anyway — this step only makes sure nothing was missed):
   list them all (`git ls-files '*.md'`) and check each against what this version changes — the documents for users (wiki,
   wiki-next, README, readme-next, GETTING-STARTED, release notes, SECURITY.md) **and** the ones for assistants (HANDOVER,
   AGENT-GUIDE, LAYOUT-AND-DESIGN, DESIGN, REQUIREMENTS, TRANSFER-CHECKLIST, SKILLS, `CLAUDE.md`, the skills, the plans' status lines).
   Search every document for each thing the version changes or removes. Correct what is out of date, then tell the
   maintainer what was checked and what was corrected. `CLAUDE.md` is checked too (he allowed updating it on 8 Dec 2026). His workflow charts are his — report, don't change.
4. Release notes `docs/releases/vX.Y.Z.md` written as in `docs/releases/TEMPLATE.md` — **"## In short" is required**
   (the app's update window shows only that part). Plain words, for users.
5. Wiki pages of this version: move `docs/wiki-next/vX.Y.Z/*.md` into `docs/wiki/` (whole files), delete the folder, update
   the note in `docs/wiki-next/README.md`. This must happen **before** the build: the build copies `docs/wiki` into the app's help.
6. README: copy `docs/readme-next/README.md` over `README.md`; update the "Upcoming changes" table in both.
7. `docs/REQUIREMENTS.md`: set the statuses to ✅ with the version; plans: status line "Released in X.Y.Z", then move the plan
   into `docs/plans/done/` and update every link to it (`docs/plans/` holds only open plans — maintainer, 11 Dec 2026).
8. Commit and push; wait for the checks.
9. Start the build (it builds, tests, signs, makes the help, publishes):
   ```
   gh api -X POST repos/GFGMNET/Workspace/actions/workflows/build-rust.yml/dispatches -f ref=main \
     -f 'inputs[version]=X.Y.Z' -F 'inputs[final]=true'      # beta: leave out final
   ```
   Never push to `main` while this build runs.
10. Check the release: `gh api repos/GFGMNET/Workspace/releases/latest` → tag, not a pre-release, assets
   `workspace-vX.Y.Z-windows-x64.zip`, `…-linux-x64.zip`, `workspace-signing.cer`, `SHA256SUMS`.
11. Close the milestone (`gh api -X PATCH repos/GFGMNET/Workspace/milestones/<n> -f state=closed`); issues closed by `Closes #n`.
12. Tell the maintainer in plain words: released, link, what is in it.

## Do not

- Create, edit or delete releases or tags directly (`gh release …` from Claude's environment is blocked) — the workflow does it.
- Reuse or move an existing tag (the workflow refuses an existing version).
- Release a Windows build that is not signed (the workflow refuses it).
