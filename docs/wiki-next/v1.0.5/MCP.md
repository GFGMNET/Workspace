# MCP

MCP ("Model Context Protocol", an open standard) lets the LLM of the chat use other programs and services — any LLM. In a project there is one place for it: the
feature **[[MCP|Feature-MCP]]** (a tab). Each card in that tab is one connection, and the app writes them to `.mcp.json`
in the project folder. Claude CLI loads that file itself; for any other LLM the app starts the servers and gives their
tools to the LLM.

A connection gets its information in one of two ways:

- **From the MCP folder.** The folder `data/mcp/` holds one YAML file per MCP: how it is started or reached, what the LLM
  keeps in the project, and an example. In a project you only write the name. See *The MCPs that come with the app* below
  and [[Add your own MCP|MCP-Add-your-own]].
- **Filled in by hand**, for one project only: the command or the address of any MCP server. See [[MCP connections|Feature-MCP]].

There is also the **Workspace MCP server**: it lets an LLM list, create and edit your projects from anywhere. See [[LLM]].

## What you need

- The [[Chat|Feature-Chat]] feature with any LLM — Claude CLI signed in, or any other LLM by its address (see [[LLM]]).
- The [[MCP|Feature-MCP]] feature in the project (**+ Feature → MCP**).

## The MCPs that come with the app

| Name to write | Program | What it needs and how to connect |
|---|---|---|
| `blender` | Blender | [[Blender|MCP-Blender]] |
| `unity` | Unity | [[Unity|MCP-Unity]] |
| `unreal` | Unreal Engine | [[Unreal Engine|MCP-Unreal]] |
| `godot` | Godot | [[Godot|MCP-Godot]] |
| `openscad` | OpenSCAD | [[OpenSCAD|MCP-OpenSCAD]] |
| `freecad` | FreeCAD | [[FreeCAD|MCP-FreeCAD]] |
| `higgsfield` | Higgsfield (online service: images and videos) | [[Higgsfield|MCP-Higgsfield]] |

Their files are in `data/mcp/` (`blender.yaml`, `unity.yaml`, …). Higgsfield is new in 1.0.2.

### Download default

A new version of the app brings new default MCPs with it. To get them without waiting for a new version, click
**Download default** in a project's **MCP** tab. The app asks the Workspace repository on GitHub
(`GFGMNET/Workspace`) for the default MCP files and puts them into `data/mcp/`:

- A default that is missing in the folder is added — also one you deleted.
- A default that is there is only replaced when the repository has a newer version of that file.
- Your own files in the folder are not touched, and nothing is switched on in a project: you use a new MCP by naming it,
  as described below.

A short message says what happened: how many are new or updated, or "Everything is up to date". It needs internet; when
GitHub can't be reached, the message says so and nothing is changed.

## Use one in a project

In the project's **MCP** tab click **New connection**, enter the name (for example `blender`) and save. Or in `project.yaml`:

```yaml
mcp:
  - blender
  - godot
```

Only the MCPs you name are used in that project. The chat then can use these programs, and what the LLM makes with them
is saved in the project, in the folder named after the MCP (`blender/`, `godot/`, …).

Since 1.0.3 the project can name another folder for an MCP, for example the one of the Gallery:

```yaml
mcp:
  - name: higgsfield
    folder: Media
```

See *Folders* on the page [[Projects]].

To switch one off in a project, delete its card in the MCP tab.

## Add a new MCP

Place a new YAML file in `data/mcp/`. The app finds it by itself; no update of the app is needed.
See [[Add your own MCP|MCP-Add-your-own]].

## Coming from 1.0.1?

In 1.0.1 the six programs were ticked under *Manage → MCP* and written as `programs:` in `project.yaml`. That section is
gone. The first start of 1.0.2 moves the names from `programs:` under `mcp:` in each project, and nothing else in your
`project.yaml` changes.
