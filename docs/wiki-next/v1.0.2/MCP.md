# MCP

MCP ("Model Context Protocol") lets Claude use other programs and services. In a project there is one place for it: the
feature **[[MCP|Feature-MCP]]** (a tab). Each card in that tab is one connection, and the app writes them to `.mcp.json`
in the project folder, which Claude CLI loads in the Chat tab or in a terminal.

A connection gets its information in one of two ways:

- **From the MCP folder.** The folder `data/mcp/` holds one YAML file per MCP: how it is started or reached, what Claude
  keeps in the project, and an example. In a project you only write the name. See *The MCPs that come with the app* below
  and [[Add your own MCP|MCP-Add-your-own]].
- **Filled in by hand**, for one project only: the command or the address of any MCP server. See [[MCP connections|Feature-MCP]].

There is also the **Workspace MCP server**: it lets Claude list, create and edit your projects from anywhere. See [[Claude]].

## What you need

- [Claude CLI](https://docs.claude.com/en/docs/claude-code) installed and signed in.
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

## Use one in a project

In the project's **MCP** tab click **New connection**, enter the name (for example `blender`) and save. Or in `project.yaml`:

```yaml
mcp:
  - blender
  - godot
```

Only the MCPs you name are used in that project. The chat then can use these programs, and what Claude makes with them
is saved in the project, in the folder named after the MCP (`blender/`, `godot/`, …).

To switch one off in a project, delete its card in the MCP tab.

## Add a new MCP

Place a new YAML file in `data/mcp/`. The app finds it by itself; no update of the app is needed.
See [[Add your own MCP|MCP-Add-your-own]].

## Coming from 1.0.1?

In 1.0.1 the six programs were ticked under *Manage → MCP* and written as `programs:` in `project.yaml`. That section is
gone. The first start of 1.0.2 moves the names from `programs:` under `mcp:` in each project, and nothing else in your
`project.yaml` changes.
