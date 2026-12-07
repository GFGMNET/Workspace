# Plan: A .gitignore in every new project

**Draft** (7 Dec 2026) — not approved, not checked, nothing is built. From the vote idea #124.

## 1) Name

A .gitignore in every new project

## 2) Planned release version

1.0.3 (the open version; maintainer, 7 Dec 2026: "next will be 1.0.3").

## 3) Feasible? Checked per function, with the result

Not checked yet. The check is written after the maintainer has answered the open points in part 5 and the plan is updated.

- Every new project gets a ready `.gitignore` file automatically — **not checked**
- With it, a project put on Git leaves out the chats, deleted items and personal settings — **not checked**

Checked: 0 · Failed: 0 · Unchecked: 2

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

Each one has Claude's suggestion. None of them is decided.

| id | question | suggestion |
|---|---|---|
| 1 | What stands in the file? | The same entries as the FAQ template (chats, deleted items, the local copy of the Version Control tab, personal Claude settings, system junk), with the comments on their own lines so that it works. |
| 2 | Does "every new project" include the example projects ("Add the example projects") and a project made from a template? | Yes, both. |
| 3 | A project folder that already has a `.gitignore` (from a template, or a project with `location:` that points to an existing folder). | The existing file is never changed. |
| 4 | Existing projects. | They get nothing; the title says new projects. The FAQ keeps the template for them. |
| 5 | The wrong template in the FAQ (see part 4): correct it now in the wiki, or with 1.0.3? | Now — it is wrong today for everyone who copies it. |

## 6) Decisions, only about this feature

| id | decision |
|---|---|
| 1 | Every new project gets a ready `.gitignore` file automatically (#124). |
| 2 | Its purpose: a project can be put on Git without the chats, deleted items and personal settings (#124). |

## 7) Risks

| id | risk | suggestion |
|---|---|---|
| 1 | A file whose name starts with a dot is hidden on Linux and easy to miss. | The wiki says that it is there and what it does. |
| 2 | Someone already put a project on Git with the chats in it. A `.gitignore` does not take them out again. | Not part of this feature (new projects only); a sentence in the FAQ. |

## 8) Detail workflow

Written out when the open points in part 5 are answered. What follows from the decisions so far:

```mermaid
flowchart TD
  A[New project] --> B[The app creates the project folder and project.yaml]
  B --> C[The app writes .gitignore into the project folder]
  C --> D[The user puts the project on Git: chats, deleted items and personal settings stay out]
```
