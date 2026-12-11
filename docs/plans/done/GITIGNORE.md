# Plan: A .gitignore in every new project

**Ready 2 Deploy** (approved by the maintainer on 7 Dec 2026: "`.gitignore` is ready 2 deploy so include it please") · built on 7 Dec 2026 · **Released in 1.0.3** (8 Dec 2026) — from the vote idea #124.

## 1) Name

A .gitignore in every new project

## 2) Planned release version

1.0.3 (the open version; maintainer, 7 Dec 2026: "next will be 1.0.3").

## 3) Feasible? Checked per function, with the result

Checked with a real Git, and with the 1.0 app server and a data folder like a real one, on Windows and Linux.
Check: `docs/plans/checks/gitignore-check.js` — GitHub Actions "Plan checks", plan = gitignore (run 47833686816,
7 Dec 2026: 18 steps on each system, none failed). The app's part was checked with the change of steps 1 and 2 in
part 8c, which is on the branch `check/gitignore`, not on `main`.

- Every new project gets a ready `.gitignore` file automatically, also the example projects and a project made from a template — **OK**
- With it, a project put on Git leaves out the chats, deleted items and personal settings (and the old FAQ template did not) — **OK**
- A `.gitignore` that is already there is never changed; existing projects get nothing; a project with `location:` gets none — **OK**
  (a template does not carry a `.gitignore` today, so "already there" was checked with a file the user changed, and one he deleted)

Checked: 3 · Failed: 0 · Unchecked: 0

## 4) Description

The maintainer, 7 Dec 2026: a new feature, "A .gitignore in every new project", it comes from GitHub issue #124.

Issue #124 (his words):

- Every new project gets a ready `.gitignore` file automatically, so a project can be put on Git without your chats,
  deleted items and personal settings.
- Today: you copy the template from the FAQ into the project folder yourself.

How it is today (read from the code and the wiki, for comparison):

- A new project is a folder `data/projects/<name>/` with its `project.yaml`. The app writes no `.gitignore`.
- The wiki FAQ ("Can I put a project on Git?") has a template to copy by hand.
- **Found while writing this plan:** the FAQ template does not work as it is written. Four of its lines have a comment
  behind the name (`chats/   # your Claude conversations`). Git reads such a line as one long name, so the chats, the
  deleted items, the local copy of the Version Control tab and the personal Claude settings are **not** left out.
  Tried with Git 2.43: with the comments on their own lines it works.

## 5) Open points, only about this feature

None. The maintainer answered the five on 7 Dec 2026 ("suggestion ok, also in version 1.0.3"); they are decisions 3 to 7 now.

## 6) Decisions, only about this feature

| id | decision |
|---|---|
| 1 | Every new project gets a ready `.gitignore` file automatically (#124). |
| 2 | Its purpose: a project can be put on Git without the chats, deleted items and personal settings (#124). |
| 3 | The file has the same entries as the FAQ template (chats, deleted items, the local copy of the Version Control tab, personal Claude settings, system junk), with the comments on their own lines so that it works. |
| 4 | "Every new project" includes the example projects ("Add the example projects") and a project made from a template. |
| 5 | A `.gitignore` that is already in the folder is never changed. |
| 6 | Existing projects get nothing. The FAQ keeps the template for them. |
| 7 | The wrong template in the FAQ is corrected now in the wiki, not only with 1.0.3. |
| 8 | Version 1.0.3. |

## 7) Risks

| id | risk | suggestion |
|---|---|---|
| 1 | A file whose name starts with a dot is hidden on Linux and easy to miss. | The wiki says that it is there and what it does. |
| 2 | Someone already put a project on Git with the chats in it. A `.gitignore` does not take them out again. | Not part of this feature (new projects only); a sentence in the FAQ. |
| 3 | A project with `location:` keeps its content in a folder that already exists somewhere else (for example the example project *Workspace (development)*, which points to the app's own folder). | The app writes nothing into such a folder (decision 5 in spirit: what is already there is not changed). Such a project gets no `.gitignore`; the FAQ template is for it. |

## 8) Detail workflow

### 8a) Flow diagram

```mermaid
flowchart TD
  A[New project: blank, from a template, or an example project] --> B[The app creates the project folder and project.yaml]
  B --> C{Is there a .gitignore already, or does the project use location:?}
  C -- yes --> D[Nothing is written]
  C -- no --> E[The app writes .gitignore into the project folder]
  E --> F[The user puts the project on Git: chats, deleted items and personal settings stay out]
```

### 8b) The file

```gitignore
# Workspace project — what should not go to Git
# your Claude conversations
chats/
# deleted items
.trash/
# local Git copy of the Version Control tab
.version-control/
# personal Claude CLI settings
.claude/settings.local.json
# system junk
Thumbs.db
desktop.ini
.DS_Store
```

### 8c) How it is done

| id | desc |
|---|---|
| 1 | `rust/crates/pw-core/src/projects.rs`, `create_project`: after `project.yaml` is written, the file of 8b is written into the new project folder — only if there is none and the project has no `location:` (decisions 1, 4, 5; risk 3). A project made from a template goes the same way. |
| 2 | `rust/crates/pw-core/src/workspace.rs`, `add_examples`: the same for each example project that is added (decision 4). |
| 3 | Nothing else writes the file: not opening a project, not changing it, not the start of the app (decision 6). |
| 4 | No screen changes. |
| 5 | Contract test `tests/contract/gitignore.test.js` (only the 1.0 app server). |
| 6 | Now: the FAQ template in `docs/wiki/FAQ.md` is corrected (decision 7). |
| 7 | Docs for 1.0.3: FAQ ("Can I put a project on Git?") and Projects in `docs/wiki-next/v1.0.3/`, DESIGN.md, REQUIREMENTS.md, release notes `docs/releases/v1.0.3.md`, `docs/readme-next/README.md`. The commit says `Closes #124`. |
