# MCP

Connections to MCP servers ([Model Context Protocol](https://modelcontextprotocol.io), an open standard). Each connection is a record; the app writes them to `.mcp.json` in the project folder. Every LLM of the **Chat** tab uses them: Claude CLI loads `.mcp.json` itself (also with `claude` in a terminal); for any other LLM the app starts the servers (`stdio`) or reaches them (`http`, `sse`) and gives their tools to the LLM, with the pictures they send; a server that needs a login gets the app's own login.

A connection is either **filled in by hand** (the command or the address of any MCP server), or it only has a **name** and
takes the rest **from the MCP folder** `data/mcp/` — that is how Blender, Unity and the other MCPs that come with the app
are used. See [[About MCP|MCP]] and [[Add your own MCP|MCP-Add-your-own]].

## What you need

- The [[Chat|Feature-Chat]] feature with any LLM — Claude CLI signed in, or any other LLM by its address (see [[LLM]]).
- What each MCP server itself needs (for example Node.js or `uv`, see its own page).

![MCP](https://raw.githubusercontent.com/GFGMNET/Workspace/main/docs/screenshots/mcp.png)

| | |
|---|---|
| Stores | `records` |
| Layout | `cards` |
| Definition | `data/features/mcp.yaml` |

## Add it to a project

```yaml
mcp:
  - blender                      # from the MCP folder: data/mcp/blender.yaml
  - name: filesystem             # filled in by hand
    transport: stdio
    command: npx
    args: [-y, "@modelcontextprotocol/server-filesystem", "."]
  - name: docs
    transport: http
    url: https://example.com/mcp
```

Or click **+ Feature** in the project's tab row.

## The definition

This is the starter definition. Change it under **Features** in the app, or in the file, and every project that uses it follows.

```yaml
# MCP connections (the open Model Context Protocol). Each connection is a record; the app writes
# them to .mcp.json in the project folder. Every LLM of the Chat uses them: Claude CLI reads
# .mcp.json itself, any other LLM gets the connections from the app.
name: MCP
icon: plug
stores: records
layout: cards
for_llm: mcp
new_item: Connection
```

## Settings

Every setting can also be set **for one project only**, under the feature key in that project's `project.yaml`.

| Setting | What it does | Default |
|---|---|---|
| `name` | Name shown on the tab | from the key |
| `icon` | Tab icon: book, lightbulb, image, folder, puzzle, plug, chat, kanban, calendar, users, map, diagram, contact, server, table, list, cards, file, terminal, issue | by layout |
| `folder` | Folder inside the project where the content goes | the key |
| `search` | Show the search box | true |
| `new_item` | Label of the **+ New** button | Connection |
| `aliases` | Other keys in project.yaml that mean this feature | none |
| `for_llm` | `mcp`: write the records to `.mcp.json` (the old name `for_claude` still works) | `mcp` |

## Connection fields

| Field | For | Example |
|---|---|---|
| `name` | all | `github` |
| `description` | all | what it is for |
| `transport` | all | `stdio` (a local program), `http` or `sse` (a server) |
| `command` + `args` | stdio | `npx` + `[-y, "@modelcontextprotocol/server-filesystem", "."]` |
| `url` | http / sse | `https://api.githubcopilot.com/mcp/` |
| `env` | stdio | `KEY=value` lines |
| `headers` | http / sse | `Authorization=Bearer …` |

A connection without command/url takes its information from the file with its name in the MCP folder (`data/mcp/<name>.yaml`)
and is shown as **from the MCP folder**. If there is no such file, it is shown as **not set up yet** and left out of `.mcp.json`.
What a connection says itself always counts: the file is only used when the connection has no command and no url.

What the LLM makes with an MCP from the folder is saved in the project folder named after it (`blender/`, …) — or, since
1.0.3, in the folder you name with `folder:` under its entry in `project.yaml` (see *Folders* on the page [[Projects]]).

## Download default

The button **Download default** in the MCP tab gets the default MCP files from the Workspace repository on GitHub into
`data/mcp/`: missing ones are added, and one that is there is only replaced by a newer version. Your own files stay, and
nothing is added to the project — you use an MCP by adding a connection with its name. See [[MCP]].

## On disk

```
projects/<project>/mcp/filesystem.yaml
projects/<project>/.mcp.json        (written by the app)
```

## Tips

- On Windows, servers started with `npx` usually need `command: cmd` and `args: [/c, npx, -y, ...]`.
- Keep tokens out of the records: save them under **Secrets** and write `${secret:name}` in `env`, `headers`, `args` or `url`. `.mcp.json` then only holds `${PW_SECRET_NAME}`, and the chat fills in the value. See [[Secrets]].

See also: [[Features]] · [[Building Blocks|Building-Blocks]] · [[Projects]]
