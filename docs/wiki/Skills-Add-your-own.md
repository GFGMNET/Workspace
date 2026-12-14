# Add your own skill

A skill for more than one project is one folder in the Skills folder `data/skills/`, with its `SKILL.md`. The app finds
it by itself: no update of the app, no restart.

## What you need

- A text editor, or a skill you got from somewhere as a folder with a `SKILL.md`. There is no screen in the app for the
  Skills folder.
- The [[Chat|Feature-Chat]] feature with any LLM — Claude CLI signed in, or any other LLM by its address (see [[LLM]]).

## The folder

```
data/skills/
  release/
    SKILL.md
    scripts/check.sh        other files of the skill, if it has any
```

The folder's name is the name you write in a project. For `data/skills/release/` that is `release`.
Use small letters, digits and `-`.

`SKILL.md` is written like every skill:

```markdown
---
name: release
description: Use this when asked to publish a new version.
---

# Release a new version

1. Run the tests.
2. Write the release notes.
```

The **description** decides when the LLM uses the skill — write it as "Use this when …".

A folder without a `SKILL.md` is not a skill and is left out. So is a folder whose name starts with `.` or `_`.

## Use it in a project

The project needs the [[Skills|Feature-Skills]] feature. In its **Skills** tab click **New skill**, enter the folder's
name (`release`) and save. Or write it in `project.yaml`:

```yaml
skills:
  - release
```

The app copies the skill into the project (`skills/release/`; projects made before 1.0.4.1: `.claude/skills/release/`),
because the LLM only finds a skill inside the project folder. For Claude CLI the app also keeps a copy in `.claude/skills/`.
Only the skills a project names are copied.

## When you change a skill

- **In the Skills folder:** every project that uses the skill gets the change the next time its Skills tab is opened or
  a chat starts there. A file you remove from the skill is removed in the projects too.
- **In a project** (in the Skills tab, or its files): the skill is that project's own from then on. The app never
  overwrites it, also when the skill changes in the Skills folder later. Other projects are not affected.
- To get the folder's version back in such a project: delete the skill there and add it again with the same name.

A skill that was written in a project stays as it is, also when a skill with the same name is put into the Skills folder
later.

## If it doesn't work

- **The new skill in the project is empty** ("Describe when Claude should use this skill."). No folder with that name
  is in `data/skills/`, the name is written differently, or the folder has no `SKILL.md`.
- **A change in the Skills folder doesn't arrive in a project.** The skill was changed inside that project, or a file
  was added next to it there. Then it is the project's own — see *When you change a skill*.

## Good to know

- A skill tells the LLM what to do, and it can bring scripts with it. **Only add skills you trust.** The chat still asks
  before the LLM runs something, as set with `permissions:` in the project.
- No skills come with the app for now. When there are default skills, **Download default** in the Skills tab gets them
  into `data/skills/` (see [[Skills|Feature-Skills]]).
- A `.git` folder inside a skill (when you got the skill with Git) is not copied into the projects.
- Next to a copied skill the app keeps a small hidden file, `.from-skills-folder.json`. It says what the app copied, so
  the app can tell whether the skill was changed in the project. Leave it there.

See also: [[Skills|Feature-Skills]] · [[LLM]] · [[Chat|Feature-Chat]]
