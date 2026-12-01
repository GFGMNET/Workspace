# Claude

The workspace is built to work with **Claude CLI**. Claude always works inside one project's folder, so it sees exactly that project's files, skills and MCP connections.

## Chat

Add the **Chat** feature to a project. Each message runs `claude` in the project folder, and the answers stream in live. Conversations are saved in `chats/` and can be continued later.

What Claude may do is set **per project** in `project.yaml`:

```yaml
chat:
  permissions: ask      # ask | auto | read-only
```

| Mode | Behaviour |
|---|---|
| `ask` | When Claude wants to change something, the chat asks: **Allow** · **Always allow in this chat** · **Don't allow** |
| `auto` | Claude may change files directly |
| `read-only` | Claude can only read |

![Chat](https://raw.githubusercontent.com/GFGMNET/Workspace/main/docs/screenshots/chat.png)

Instead of Claude the chat can also use a local model in **LM Studio** (`engine: lmstudio`) — see [[Chat|Feature-Chat]].

## Skills and MCP

- **Skills** feature: each skill is `.claude/skills/<name>/SKILL.md` in the project. Claude CLI uses them automatically.
- **Skills from the Skills folder:** a skill for more than one project is a folder in `data/skills/`. A project that names it gets a copy; a change in the folder arrives in the project unless the skill was changed there. See [[Add your own skill|Skills-Add-your-own]].
- **MCP** feature: each connection is a record; the app writes them to `.mcp.json`, which Claude CLI loads.
  - A local server needs `command` + `args`. On Windows, `npx` usually needs command `cmd` and args `/c`, `npx`, …
  - A remote server needs a `url`.
- **MCPs from the MCP folder:** Blender, Unity, Unreal Engine, Godot, OpenSCAD, FreeCAD and Higgsfield come with the app as files in `data/mcp/`. In a project, add a connection with just the name (`blender`). A new file in that folder is a new MCP. See [[MCP]].

![MCP](https://raw.githubusercontent.com/GFGMNET/Workspace/main/docs/screenshots/mcp.png)

## Claude CLI in a terminal

In a project, open **Manage** (gear icon) → **Copy Claude CLI command**: it copies `cd <project> && claude`. Skills and MCP work there too.

## Let Claude manage the workspace

Register the workspace MCP server once — the program is its own MCP server:

```
claude mcp add project-workspace --scope user -- "C:\Workspace\Workspace.exe" mcp
```

(Linux: `-- /path/to/workspace-server mcp`.)

The name `workspace` is reserved in Claude CLI, so the server is called **project-workspace**.

Claude can then list, create and edit projects, features, pages and records from anywhere, for example: *"create a project Office Move with a wiki, tasks and contacts"*.

Tools: `list_projects`, `get_project`, `create_project`, `update_project_yaml`, `list_features`, `save_feature`, `list_items`, `read_item`, `create_item`, `write_item`, `backlinks`, `search`.
