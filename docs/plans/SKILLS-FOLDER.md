# Plan: Skills: from the Skills folder

**Draft** (1 Dec 2026) — not approved, nothing is built. An upgrade of the feature Skills, done like the MCP rework
(plan [MCPs for programs: from YAML files](MCP-YAML.md)).

## 1) Name

Skills: from the Skills folder

## 2) Planned release version

1.0.2 (maintainer, 1 Dec 2026: before this release is closed).

## 3) Feasible? Checked per function, with the result

Not checked yet in the way the plan rules ask for: "Plan checks" on GitHub, plan = skills-folder, on Windows and Linux.
The check is `docs/plans/checks/skills-folder-check.js`. This plan changes the app, so it gets a check like the MCP
rework did.

A first run by Claude on 1 Dec 2026, on Linux only and with the old 0.x server: 19 of 19 steps OK. It does not count as
the check.

- A new skill is added by placing it in the Skills folder, without a new version of the app — **not checked yet**
- A project with the feature Skills gets a skill from the folder by naming it; only the named ones — **not checked yet**
- A skill that was written or changed in the project stays as it is — **not checked yet**
- A skill that changed in the folder is copied again, unless it was changed inside the project — **not checked yet**
- The skills that projects have today work as before — **not checked yet**

Checked: 0 · Failed: 0 · Unchecked: 5

## 4) Description

The maintainer, 1 Dec 2026:

- Before we close this release, rework the feature Skills like we did with MCP.
- Currently there are no default skills, but that is fine.

How Claude understood it (told to the maintainer the same day):

- Skills live in their own folder in the data folder, like `data/mcp/` for the MCPs.
- To add a new skill, someone places it in that folder. The app is not updated.
- A project with the feature Skills names the skills it uses.
- No default skills come with the app for now.

How it is today (read from the code, for comparison):

- A skill belongs to one project. It is the file `.claude/skills/<name>/SKILL.md` inside that project, and the Claude CLI
  loads the skills of the project folder it runs in.
- In the Skills tab a skill is a page. A new skill, or a name under `skills:` in `project.yaml`, starts as a short empty
  text ("Describe when Claude should use this skill.").
- To use the same skill in two projects, it has to be written or copied by hand in both.

One thing is different from the MCPs: the Claude CLI only finds a skill when it lies inside the project folder. So a skill
from the Skills folder has to be copied into the project that names it. For an MCP the app only writes one line.

## 5) Open points, only about this feature

None. The maintainer answered the three on 1 Dec 2026 ("ok with your suggestion"); they are decisions 5 to 7 now.

## 6) Decisions, only about this feature

| id | decision |
|---|---|
| 1 | The feature Skills is reworked like the MCPs were (maintainer, 1 Dec 2026). |
| 2 | Version 1.0.2: before this release is closed (maintainer, 1 Dec 2026). |
| 3 | No default skills come with the app for now (maintainer, 1 Dec 2026). |
| 4 | Taken over from the MCP rework, because it is done "like MCP": a new skill is added by placing it in the folder, the app is not updated for it · only the skills a project names are used there · what a project has itself counts · the folder only, no page for it in the app · the skills in the folder are treated like any other file, nothing extra is built to protect them · the wiki says how to add a skill. |
| 5 | The folder is `data/skills/`, and each skill is a folder with its `SKILL.md` in it: `data/skills/<name>/SKILL.md` — the form the Claude CLI uses (open point 1, 1 Dec 2026). |
| 6 | A skill from the folder is copied into the project that names it, because the Claude CLI needs it there. When the skill changes in the folder later, the project gets the change — as long as nobody changed that skill inside the project. A skill changed inside the project stays as it is and is never overwritten (open point 2, 1 Dec 2026). |
| 7 | Nothing changes on the Skills tab: a skill from the folder is shown like every other skill (open point 3, 1 Dec 2026). |
| 8 | Only the skills a project names are copied into it, not all that are in the folder (the maintainer asked on 1 Dec 2026; told so, as in decision 4). |

## 7) Risks

| id | risk | suggestion |
|---|---|---|
| 1 | A skill from the folder is copied into the project. If the app took a skill that someone changed inside the project for an unchanged one, it would overwrite his work. | Decision 6. The app only replaces a skill when it is exactly what the app itself put there: the empty start text, or the last copy from the folder. A file of one's own next to a copied skill also makes it the project's own. Anything else is never touched. The check covers it. |
| 2 | A skill tells Claude what to do, and can bring scripts with it. A skill copied from somewhere can make Claude do things you don't want. | The wiki says: only add skills you trust. The chat's permission questions stay on. |
| 3 | The skills that projects have today must work exactly as before. | A check and a test cover it. The existing tests of the feature Skills stay and must pass. |
| 4 | Rust can't be built in Claude's environment. | As always: the workflows on GitHub build and test it. |

## 8) Detail workflow

### 8a) Flow diagram

```mermaid
flowchart TD
  A[Someone places a skill in data/skills/] --> B[The app finds it: no new version of the app]
  B --> C[Project: the feature Skills, with the name of the skill under it]
  C --> D[The app copies the skill into .claude/skills/ of the project]
  D --> E[Chat: the Claude CLI loads the skill, as today]
```

### 8b) The files

Decision 5:

```
data/skills/
  release/
    SKILL.md
```

In a project, as today — the name is the folder's name:

```yaml
skills:
  - release
```

### 8c) How it is done

| id | desc |
|---|---|
| 1 | The app reads the Skills folder each time it needs it, like the MCP folder, so a new skill is found without a restart (decision 5). |
| 2 | When a project names a skill that is in the folder — a name under `skills:` in `project.yaml`, or "New skill" with that name in the Skills tab — the app copies the skill into `.claude/skills/<name>/` of the project instead of writing the empty start text. A skill that is not in the folder starts with the empty text, as today. |
| 3 | When the Skills tab is opened and when a chat begins, the app looks again: a skill the project uses that changed in the folder is copied again, unless it was changed inside the project (decision 6, risk 1). The app remembers what it copied in a small hidden file next to the skill (`.from-skills-folder.json`): the skill counts as unchanged when its files are exactly what that file says. A file that is gone in the folder goes in the project too. |
| 4 | Nothing changes for skills written in a project, and no project file has to be moved (there was no `programs:` for skills). |
| 5 | No screen changes (decision 7). No default skills come with the app (decision 3). |
| 6 | Tests in `tests/contract/` for the folder; the existing tests of the feature Skills stay. |
| 7 | The check for part 3 in `docs/plans/checks/`, before approval. |
| 8 | Docs: the wiki pages Skills and Claude, a new page "Add your own skill", DESIGN.md, REQUIREMENTS.md, readme-next, release notes `docs/releases/v1.0.2.md`, and `docs/AGENT-GUIDE.md` (how the Skills folder works). |
