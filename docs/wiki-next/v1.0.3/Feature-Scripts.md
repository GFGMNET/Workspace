# Scripts

Script files with a code editor: syntax colours, line numbers, Tab indents, Ctrl+S saves. **+ Script** starts from a template. For the bigger editor — two scripts side by side, maximize, search and replace — use **Files** of the switch at the top right of the project ([[Editor]]).

## What you need

- Nothing extra.

| | |
|---|---|
| Stores | `files` |
| Layout | `code` |
| Definition | `data/features/scripts.yaml` |

## Add it to a project

```yaml
scripts:
# or a folder of their own, e.g. an existing tools folder:
# scripts: { folder: tools }
```

Since 1.0.3 Scripts has no folder `scripts/` of its own: the tab shows the **project's own folder**, and a new script is
saved there (or in the sub folder you are in). See *Folders* on the page [[Projects]].

Or click **+ Feature** in the project's tab row.

## The definition

This is the starter definition. Change it under **Features** in the app, or in the file, and every project that uses it follows.

```yaml
# Scripts with a code editor (PowerShell, batch, Bash, Python, ...). Each script is a normal file;
# the switch Project / Files at the top right opens the bigger editor.
name: Scripts
icon: terminal
stores: files
layout: code
new_item: Script
```

## Settings

Every setting can also be set **for one project only**, under the feature key in that project's `project.yaml`.

| Setting | What it does | Default |
|---|---|---|
| `name` | Name shown on the tab | from the key |
| `icon` | Tab icon: book, lightbulb, image, folder, puzzle, plug, chat, kanban, calendar, users, map, diagram, contact, server, table, list, cards, file, terminal, issue | by layout |
| `folder` | Folder inside the project where the content goes; `.` is the project's own folder | `.` |
| `search` | Show the search box | false |
| `new_item` | Label of the **+ New** button | Script |
| `aliases` | Other keys in project.yaml that mean this feature | none |

## Templates

**+ Script** asks for a name and a type and starts from a small template: PowerShell (`.ps1`), batch (`.bat`), Bash (`.sh`), Python (`.py`), JavaScript (`.js`), SQL (`.sql`), Markdown or text. Any other file name works too — the editor colours it by its extension.

Running scripts from the app isn't built in; use a terminal of your computer in the project's folder.

## On disk

```
projects/<project>/scripts/
  backup-nas.ps1
  cleanup.py
```

See also: [[Features]] · [[Building Blocks|Building-Blocks]] · [[Projects]]
