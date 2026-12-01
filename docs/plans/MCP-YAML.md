# Plan: MCPs for programs: from YAML files

**Draft** (1 Dec 2026) — not approved, nothing is built. An upgrade of the MCPs for programs
(plans [BLENDER](BLENDER.md), [UNITY](UNITY.md), [UNREAL](UNREAL.md), [GODOT](GODOT.md), [OPENSCAD](OPENSCAD.md), [FREECAD](FREECAD.md))
and of the feature "MCP".

## 1) Name

MCPs for programs: from YAML files

## 2) Planned release version

1.0.2 (maintainer, 1 Dec 2026).

## 3) Feasible? Checked per function, with the result

Not checked yet in the way the plan rules ask for: "Plan checks" on GitHub, plan = mcp-yaml, on Windows and Linux
(decision 11). The check is `docs/plans/checks/mcp-yaml-check.js`.

A first run by Claude on 1 Dec 2026, on Linux only and with the old 0.x server (the 1.0 app can't be built in Claude's
environment): 50 of 50 steps OK. One part could not run there: comparing the six files with what the 1.0 app really
passes to the Claude CLI today. That part runs on GitHub. This first run does not count as the check.

- A new MCP is added with a new YAML file in `data/mcp/`; the app finds it without a new version of the app — **not checked yet**
- A project with the feature MCP uses an MCP from the folder by its name — **not checked yet**
- The app reads an MCP's information from its file — **not checked yet**
- The six MCPs of today come with the app as files — **not checked yet**
- Projects that have `programs:` today keep working: their names move under the feature MCP (decision 18) — **not checked yet**
- A missing built-in file is added; a file is only replaced when its `version:` number went up — **not checked yet**
- A key an MCP needs comes from the Secrets (`${secret:name}`) — **not checked yet**
- A broken or incomplete file is left out, with a note in the chat — **not checked yet**

Checked: 0 · Failed: 0 · Unchecked: 8

## 4) Description

The maintainer, 1 Dec 2026:

- The MCPs for programs were designed wrong and have to be reworked.
- If someone wants to add a new MCP, he doesn't need to update the app. He just creates a new YAML file, places it in
  the folder, and the app finds it.
- In a new project I add the feature MCP, and the MCPs that are in the MCP folder are available there.
- So there is only one "MCP" in a project: the feature MCP (`mcp:` in `project.yaml`), with the names of the MCPs
  under it. `programs:` and its tick boxes under Manage → MCP are no longer needed. (Claude's words, confirmed by the
  maintainer: "that is what I meant".)

How it is today (read from the code, for comparison). Two different things are both called "MCP":

- **The MCPs for programs.** A fixed list of six inside the program (`rust/crates/pw-core/src/programs.rs`): for each one
  its name, how its MCP server is started or reached, and what Claude keeps in the project folder. A project switches
  one on with `programs:` in `project.yaml`, or with the tick box under Manage → MCP. A seventh needs a new version of
  the app.
- **The feature "MCP"** (`mcp:` in `project.yaml`, a tab in the project). Each connection is a card you fill in yourself
  (name, how it is started or reached). It is saved as a YAML file inside that project and belongs to that project
  only. A card that says nothing about how to start or reach it is shown as "not set up yet" and is not used.

## 5) Open points, only about this feature

None. The maintainer answered all seventeen on 1 Dec 2026; they are decisions 4 to 21 now.

## 6) Decisions, only about this feature

| id | decision |
|---|---|
| 1 | A new MCP is added by creating a new YAML file where its information is stored. The app is not updated for it (maintainer, 1 Dec 2026). |
| 2 | This rework comes first. Higgsfield is a separate plan and comes after it (maintainer, 1 Dec 2026). |
| 3 | The plan is shown to the maintainer before anything is built (maintainer, 1 Dec 2026). |
| 4 | Version 1.0.2 (open point 1, 1 Dec 2026). |
| 5 | The files live like the features, in a folder called `mcp`: `data/mcp/`, one file per MCP (open point 2, 1 Dec 2026). |
| 6 | The six MCPs of today are transferred: they become six such files that come with the app, like the built-in features. Projects that already have `programs:` keep working (open point 4, 1 Dec 2026; how: decision 18). |
| 7 | When a later version of the app brings a changed file: a missing file is added, and a file is only replaced when its `version:` number went up. No "(deprecated)" copies (open point 5, 1 Dec 2026). |
| 8 | As decided in the MCP plans (2026-11-20): the results are kept in the project folder named after the MCP, and the app tells Claude so in the chat (open point 6, 1 Dec 2026). The other part of that answer, switching on with `programs:` and the tick box, was changed the same day by decision 16. |
| 9 | A key an MCP needs comes from the Secrets with `${secret:name}`, the same way as for MCP connections (open point 9, 1 Dec 2026). |
| 10 | A broken or incomplete file: the MCP is left out, and the chat says so in a note, as today for a name it doesn't know. No change to a screen (open point 10, 1 Dec 2026). |
| 11 | The rule "no checks for MCPs" does not apply to this plan: it gets checks like every other feature, before approval (open point 11, 1 Dec 2026 — answer "no"). |
| 12 | The wiki article per MCP stays required for the MCPs that come with the app. For files a user adds himself there is one wiki page "Add your own MCP" (open point 12, 1 Dec 2026). |
| 13 | What is in a file (open point 3, 1 Dec 2026; examples in 8b). The file's name is the name written under `mcp:` in the project (decision 16; when this point was answered it was still `programs:`) and the name of the folder for the results. In the file: `name`, how the MCP server is started (`transport: stdio`, `command`, `args`, `env`) or reached (`transport: http`, `url`, `headers`), `keep` (what Claude keeps in the project folder), `example` (an example sentence; where it is shown: decision 20), and `version` for the files that come with the app. |
| 14 | The folder only: a new file is made in `data/mcp/` with a text editor. No page for the MCP files in the app (open point 7, 1 Dec 2026). |
| 15 | The MCP files are treated like any other file in the data folder; nothing extra is built to protect them. The maintainer: the Claude CLI normally only has the right to write in the project itself, not in the level above it (open point 8, 1 Dec 2026). |
| 16 | The handling (maintainer, 1 Dec 2026): a project gets the feature MCP (`mcp:` in `project.yaml`), and the MCPs from `data/mcp/` are used there by their names. There is only one "MCP" in a project. `programs:` and its tick boxes under Manage → MCP are no longer needed. |
| 17 | Only the MCPs named in a project are on there, not all that are in the folder (open point 13, 1 Dec 2026). |
| 18 | Projects that have `programs:` today: at the first start after the update the app moves the names from `programs:` under the feature MCP of the project. It adds the feature if the project doesn't have it. Only these lines change, comments stay. The section "MCP" under Manage is removed (open point 14, 1 Dec 2026). |
| 19 | The connections a project has in its MCP tab, filled in by hand, stay as they are. What is written in the project counts; the file in the folder is used only when the card says nothing itself about how to start or reach it (open point 15, 1 Dec 2026). |
| 20 | A card that takes its information from the folder says "from the MCP folder" instead of "not set up yet". The example sentence from the file is shown on the card where a connection's description is shown today. Nothing else on the screen changes (open point 16, 1 Dec 2026). |
| 21 | The wiki is the place for the default MCPs (the ones that come with the app) and for how to add them. In the app there is no list to pick from: the name is typed, with "+ New Connection" or under `mcp:` in `project.yaml` (open point 17, 1 Dec 2026). |

## 7) Risks

| id | risk | suggestion |
|---|---|---|
| 1 | A YAML file then decides which program the app starts when a chat begins. A wrong file, or one copied from somewhere, can start anything on the PC. Today the MCPs for programs can only start the six fixed entries. (The connections in a project's MCP tab can already start a program today.) The chat's permission questions don't cover this: they ask before a tool is used, not before the MCP server is started. | Decision 15. The folder `data/mcp/` is above the project folders. The app starts the Claude CLI inside the project folder, and there it can't write above that folder unless the person allows it in the chat (read in `chat.rs` and in Claude Code's help pages on 1 Dec 2026, not tried). The wiki says: only add MCP files you trust. |
| 2 | 1.0.1 is out since 26 Nov 2026: there can be projects with `programs:`. They must keep working after the update. | Decision 18, and a check and a test cover it. |
| 3 | The feature MCP is in use: the connections people filled in by hand must work exactly as before. | Decision 19. The existing tests for the MCP feature stay as they are and must pass. |
| 4 | Someone changes one of the six files, and a later version brings a higher `version:` number for it: his change is replaced (decision 7). | The wiki says it. Who wants to keep his own version copies the file under a new name. |
| 5 | MCPs that users add themselves are tested by nobody. | The wiki page "Add your own MCP" says so (decision 12). |
| 6 | The section "MCP" under Manage was approved as a screen (plans BLENDER … FREECAD, decision 6). Removing it changes that screen. | Decision 18. Nothing else on that screen changes. |
| 7 | A file that comes with the app and that a user deletes comes back at the next start (decision 7: a missing file is added). | It does nothing unless a project names it (decision 17). The wiki says it. |
| 8 | Found by the check (1 Dec 2026): the app's usual way of changing `project.yaml` writes a part again when its value changes. Moving the names into an `mcp:` part that is already there would lose the comments inside that part. | The names are added as new lines at the end of that part, so nothing in it is written again. The check covers it. Only a part written on one line (`mcp: { … }`) is written again; no comment can be inside it. |
| 9 | Rust can't be built in Claude's environment. | As always: the workflows on GitHub build and test it. |

## 8) Detail workflow

### 8a) Flow diagram

```mermaid
flowchart TD
  A[Someone creates a YAML file in data/mcp/] --> B[The app finds it: no new version of the app]
  B --> C[Project: the feature MCP, with the name of the MCP under it]
  C --> D[Chat: the app starts the Claude CLI and adds the MCP server from the file]
  D --> E[Claude works with the program, the results are kept in the project]
```

### 8b) The YAML file

Decision 13. The first six examples are the MCPs of today, with exactly what the app holds for them now.

Started on this PC (`transport: stdio`):

```yaml
# data/mcp/blender.yaml
name: Blender
transport: stdio
command: uvx
args: [blender-mcp]
keep: the .blend files and exports
example: Build me a Medieval Tavern in Blender, use Low Poly
```

```yaml
# data/mcp/godot.yaml
name: Godot
transport: stdio
command: uvx
args: [godot-ai, attach]
keep: the Godot project
example: Build me a small medieval village level in Godot, use Low Poly
```

```yaml
# data/mcp/openscad.yaml
name: OpenSCAD
transport: stdio
command: uvx
args: [openscad-mcp]
keep: the .scad models and STL files
example: Build me a wall bracket for a 30 mm pipe in OpenSCAD, ready for 3D printing
```

Started on this PC, with a setting for the program (`env`):

```yaml
# data/mcp/freecad.yaml
name: FreeCAD
transport: stdio
command: freecad-mcp
env:
  FREECAD_MODE: xmlrpc
keep: the FreeCAD files (.FCStd) and exports
example: Build me a mounting plate 80×40 mm with four M4 holes in FreeCAD and export it as STL
```

Already running, reached by its address (`transport: http`):

```yaml
# data/mcp/unity.yaml
name: Unity
transport: http
url: http://localhost:8080/mcp
keep: the Unity project
example: Build me a small medieval village scene in Unity, use Low Poly
```

```yaml
# data/mcp/unreal.yaml
name: Unreal
transport: http
url: http://127.0.0.1:8000/mcp
keep: the Unreal project
example: Build me a medieval market square in Unreal, use Low Poly
```

A new MCP someone adds himself, with a key from the Secrets (decision 9). The service here is made up:

```yaml
# data/mcp/my-service.yaml
name: My service
transport: http
url: https://example.com/mcp
headers:
  Authorization: Bearer ${secret:my-service-token}
keep: the files it makes
example: Make me a report with My service
```

A file that comes with the app and was changed in a later version carries a number (decision 7). No number means 1:

```yaml
# data/mcp/blender.yaml
version: 2
name: Blender
transport: stdio
command: uvx
args: [blender-mcp]
keep: the .blend files and exports
example: Build me a Medieval Tavern in Blender, use Low Poly
```

In a project (decision 16). The name is the file's name:

```yaml
mcp:
  - blender
  - my-service
```

A connection filled in by hand stays possible next to them, as today (decision 19):

```yaml
mcp:
  - blender
  - name: filesystem
    transport: stdio
    command: npx
    args: [-y, "@modelcontextprotocol/server-filesystem", "."]
```

### 8c) How it is done

| id | desc |
|---|---|
| 1 | The fixed list in `rust/crates/pw-core/src/programs.rs` goes away. The app reads the files in `data/mcp/` each time it needs them, like the feature files, so a new file is found without a restart (decisions 1, 5 and 13). |
| 2 | The feature MCP (`rust/crates/pw-core/src/items.rs`, where the app writes `.mcp.json` for the Claude CLI): a connection whose name is the name of a file in `data/mcp/`, and that says nothing itself about how to start or reach it, takes that from the file (decisions 17 and 19). It then goes into `.mcp.json` like every other connection. |
| 3 | The chat (`rust/crates/pw-server/src/chat.rs`): for these connections the app creates the folder for the results and tells Claude what to keep there (`keep`, decision 8). The part that reads `programs:` goes away. |
| 3b | First start after the update: in every project the names from `programs:` are moved under the feature MCP (decision 18). `programs:` is taken out with the app's own way of changing `project.yaml`, which keeps comments. The names are added as new lines at the end of the `mcp:` part, or as a new `mcp:` part when the project has none (risk 8). |
| 3c | A name under `mcp:` makes a card in the MCP tab, as the entries of every feature do today. The cards are what counts: an MCP is switched off in a project by deleting its card. |
| 4 | Keys: `${secret:name}` in a file is filled from the Secrets for the chat. The feature MCP already does this for `.mcp.json` (decision 9). |
| 5 | Screens: the section "MCP" under Manage and its example sentences in `app/public/app.js` are removed (decision 18). A card that comes from the folder says "from the MCP folder" and shows the example sentence where the description is (decision 20). No new page and no list to pick from (decisions 14 and 21). |
| 6 | The six MCPs of today come with the app as files, next to the built-in features (`app/starter/`), and are copied into `data/mcp/` like those: a missing file is added, a file is replaced only on a higher `version:` number (decisions 6 and 7). |
| 7 | A broken or incomplete file is left out, with a note in the chat (decision 10). |
| 8 | Tests: `tests/contract/programs.test.js` expects exactly six fixed programs and `programs:` today. It is rewritten for the files and the feature MCP, plus a new test: a new file gives a new MCP without a new program. The existing tests of the MCP feature stay and must pass (risk 3). |
| 9 | Checks for part 3 in `docs/plans/checks/` (decision 11), before approval. |
| 10 | Docs, updated with the build (maintainer, 1 Dec 2026: the documentation for the MCPs has to be updated as well). Wiki, in `docs/wiki-next/v1.0.2/`: the page MCP (one "MCP" instead of two kinds, with the list of the default MCPs, decision 21), the feature page of MCP, the six pages Blender, Unity, Unreal, Godot, OpenSCAD and FreeCAD (they say "tick the program" and `programs:` today), the pages Claude, FAQ, Home and Projects where they name `programs:` or Manage → MCP, a new page "Add your own MCP" (decision 12), and the sidebar. Also DESIGN.md, REQUIREMENTS.md, readme-next and the release notes `docs/releases/v1.0.2.md`. |
