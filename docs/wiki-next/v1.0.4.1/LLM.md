# LLM

The workspace works with **any LLM**: Claude through Claude CLI, or any other LLM by its address — a model on your PC
(LM Studio, Ollama, …) or a service on the internet. Nothing in the app is tied to one of them. The LLM always works
inside one project's folder, so it sees exactly that project's files, skills and MCP connections.

## Chat

Add the **Chat** feature to a project. Each message goes to the project's LLM, and the answer streams in live.
Conversations are saved in `chats/` and can be continued later.

Which LLM answers is set **per project** in `project.yaml`:

```yaml
# Claude, through Claude CLI (the default)
chat:
  permissions: ask

# any other LLM: its address, the model, and a token if it needs one
chat:
  engine: llm
  url: http://127.0.0.1:11434/v1
  model: qwen3:8b
  token: ${secret:llm_token}
  permissions: ask
```

The token is entered once under **Settings → Secrets** with the name `llm_token`; `project.yaml` only names it. A second
LLM with another token uses a second name, e.g. `token: ${secret:llm_token_2}`. Details: [[Chat|Feature-Chat]].

What the LLM may do is set with `permissions:` — the same for every LLM:

| Mode | Behaviour |
|---|---|
| `ask` | When the LLM wants to change something, the chat asks: **Allow** · **Always allow in this chat** · **Don't allow** |
| `auto` | The LLM may change files directly |
| `read-only` | The LLM can only read |

![Chat](https://raw.githubusercontent.com/GFGMNET/Workspace/main/docs/screenshots/chat.png)

## Skills and MCP

Both are open standards, and every LLM of the chat uses them.

- **Skills** feature ([Agent Skills](https://agentskills.io)): each skill is `skills/<name>/SKILL.md` in the project.
  Claude CLI loads them itself (the app keeps a copy in `.claude/skills/` for it); any other LLM gets the list of skills
  from the app and reads a skill when a task fits it. Projects made before 1.0.4.1 keep their skills in `.claude/skills/`.
- **Skills from the Skills folder:** a skill for more than one project is a folder in `data/skills/`. A project that
  names it gets a copy; a change in the folder arrives in the project unless the skill was changed there.
  See [[Add your own skill|Skills-Add-your-own]].
- **MCP** feature ([Model Context Protocol](https://modelcontextprotocol.io)): each connection is a record; the app
  writes them to `.mcp.json`. Claude CLI loads that file itself; for any other LLM the app starts the servers and gives
  their tools to the LLM, with the pictures they send (for models that can take pictures). An MCP tool always asks first
  (unless you chose **Always allow in this chat**). An MCP that needs a login (Higgsfield) gets the app's own login,
  once in the browser.
  - A local server needs `command` + `args`. On Windows, `npx` usually needs command `cmd` and args `/c`, `npx`, …
  - A remote server needs a `url`.
- **MCPs from the MCP folder:** Blender, Unity, Unreal Engine, Godot, OpenSCAD, FreeCAD and Higgsfield come with the
  app as files in `data/mcp/`. In a project, add a connection with just the name (`blender`). A new file in that folder
  is a new MCP. See [[MCP]].

![MCP](https://raw.githubusercontent.com/GFGMNET/Workspace/main/docs/screenshots/mcp.png)

## Claude CLI in a terminal

In a project, open **Manage** (gear icon) → **Copy Claude CLI command**: it copies `cd <project> && claude`. Skills and
MCP work there too.

## Let an LLM manage the workspace

The program is its own MCP server. Any tool that can use MCP servers can register it; with Claude CLI:

```
claude mcp add project-workspace --scope user -- "C:\Workspace\Workspace.exe" mcp
```

(Linux: `-- /path/to/workspace-server mcp`.)

The name `workspace` is reserved in Claude CLI, so the server is called **project-workspace**.

The LLM can then list, create and edit projects, features, pages and records from anywhere, for example: *"create a
project Office Move with a wiki, tasks and contacts"*.

Tools: `list_projects`, `get_project`, `create_project`, `update_project_yaml`, `list_features`, `save_feature`,
`list_items`, `read_item`, `create_item`, `write_item`, `backlinks`, `search`.
