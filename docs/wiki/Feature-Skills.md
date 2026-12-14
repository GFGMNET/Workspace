# Skills

Agent skills ([Agent Skills](https://agentskills.io), an open standard): each skill is a `SKILL.md` file that tells the LLM how to do a task. Every LLM of the **Chat** tab uses them: Claude CLI loads them itself (also with `claude` in a terminal), any other LLM gets the list of skills from the app and reads a skill when a task fits it.

## What you need

- The [[Chat|Feature-Chat]] feature with any LLM — Claude CLI signed in, or any other LLM by its address (see [[LLM]]).

| | |
|---|---|
| Stores | `markdown` |
| Layout | `pages` |
| Definition | `data/features/skills.yaml` |

## Add it to a project

```yaml
skills:
  - title: release
    description: Use this when asked to publish a new version.
```

Or click **+ Feature** in the project's tab row.

## Skills from the Skills folder

A skill you want in more than one project goes into the **Skills folder** `data/skills/` — one folder per skill, with
its `SKILL.md`. A project uses it by naming it:

```yaml
skills:
  - release
```

Or click **New skill** in the Skills tab and enter the name of the skill (`release`).

- The app copies the skill into the project (`skills/release/`), the whole skill with its other files. For Claude CLI,
  which only finds a skill in `.claude/skills/`, the app keeps a copy there too (marked with a `.workspace-copy` file;
  change the skill in the Skills tab, not in that copy). Projects made before 1.0.4.1 keep their skills in `.claude/skills/`.
- **Only the skills a project names** are copied, not everything in the folder.
- When the skill changes in the folder later, the project gets the change the next time you open the Skills tab or start
  a chat.
- **A skill you change inside the project is yours:** the app never overwrites it, also when the folder changes.
- A name that is not in the folder starts as an empty skill, as before.

How to add a skill to the folder: [[Add your own skill|Skills-Add-your-own]].

## Download default

The button **Download default** in the Skills tab gets the default skills from the Workspace repository on GitHub
(`GFGMNET/Workspace`) into the Skills folder `data/skills/`:

- A default skill that is missing in the folder is added.
- One that is there is only replaced when the repository has a newer version of it.
- Your own skills in the folder are not touched, and nothing is added to the project: you use a default skill by naming
  it, as described above.

**There are no default skills yet**, so for now the button says so. It needs internet; when GitHub can't be reached, a
short message says so and nothing is changed.

## The definition

This is the starter definition. Change it under **Features** in the app, or in the file, and every project that uses it follows.

```yaml
# Agent skills (the open Agent Skills standard). Each skill is skills/<name>/SKILL.md
# Every LLM of the Chat uses them: Claude CLI loads them itself, any other LLM gets them from the app.
name: Skills
icon: puzzle
stores: markdown
layout: pages
for_llm: skills
new_item: Skill
aliases: [skils, skill]
```

## Settings

Every setting can also be set **for one project only**, under the feature key in that project's `project.yaml`.

| Setting | What it does | Default |
|---|---|---|
| `name` | Name shown on the tab | from the key |
| `icon` | Tab icon: book, lightbulb, image, folder, puzzle, plug, chat, kanban, calendar, users, map, diagram, contact, server, table, list, cards, file, terminal, issue | by layout |
| `folder` | Folder inside the project where the content goes | the key |
| `search` | Show the search box | true |
| `new_item` | Label of the **+ New** button | Skill |
| `aliases` | Other keys in project.yaml that mean this feature | none |
| `for_llm` | `skills`: store pages as `<folder>/<name>/SKILL.md` (the old name `for_claude` still works) | `skills` |
| `folder` | | `skills` (with the old name `for_claude`: `.claude/skills`) |

## Writing a skill

```markdown
---
name: release
description: Use this when asked to publish a new version.
---

# Release a new version

1. ...
```

The **description** decides when the LLM uses the skill — write it as "Use this when …".

## On disk

```
skills/                                 the Skills folder (for all projects)
  release/
    SKILL.md
projects/<project>/skills/              the skills of one project
projects/<project>/.claude/skills/      the copy for Claude CLI
  release/
    SKILL.md
    .from-skills-folder.json            only next to a copy from the Skills folder: what the app copied
```

## Tips

- Also accepts the keys `skils` and `skill`.
- To get the folder's version of a skill back after you changed it in the project: delete the skill in the project and
  add it again with the same name.

See also: [[Add your own skill|Skills-Add-your-own]] · [[Features]] · [[Building Blocks|Building-Blocks]] · [[Projects]]
