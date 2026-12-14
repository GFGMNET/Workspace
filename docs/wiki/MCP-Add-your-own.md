# Add your own MCP

A new MCP is one YAML file in the folder `data/mcp/`. The app finds it by itself: no update of the app, no restart.

## What you need

- The MCP server you want to use, and what it needs itself (for example Node.js or `uv` — see its own page).
- A text editor. There is no screen in the app for these files.
- The [[Chat|Feature-Chat]] feature with any LLM — Claude CLI signed in, or any other LLM by its address (see [[LLM]]).

## The file

The file's name is the name you write in a project, and the name of the project folder for the results.
For `data/mcp/my-service.yaml` that is `my-service`. Use small letters, digits and `-`.

A program the app starts on this PC:

```yaml
# data/mcp/blender.yaml
name: Blender
transport: stdio
command: uvx
args: [blender-mcp]
keep: the .blend files and exports
example: Build me a Medieval Tavern in Blender, use Low Poly
```

A program that needs a setting:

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

A server that is already running and is reached by its address, with a key from the [[Secrets]]:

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

| Line | Meaning |
|---|---|
| `name` | The name shown for it. **Required.** |
| `transport` | `stdio`: the app starts a program on this PC. `http` (or `sse`): the server is already running. |
| `command`, `args`, `env` | For `stdio`: the program, what is passed to it, and its settings. `command` is **required**. |
| `url`, `headers` | For `http` / `sse`: the address (**required**) and what is sent with every request. |
| `keep` | What the LLM keeps in the project folder named after the MCP. The app tells the LLM so in every chat. |
| `example` | An example sentence for the chat. It is shown on the card in the MCP tab. |
| `version` | Only for the files that come with the app: see *The files that come with the app*. |

These are the same lines as in a connection you fill in by hand ([[MCP connections|Feature-MCP]]), plus `keep` and `example`.

## Use it in a project

The project needs the [[MCP|Feature-MCP]] feature. In its **MCP** tab click **New connection**, enter the file's name
(`my-service`) and save. The card says **from the MCP folder**. Or write it in `project.yaml`:

```yaml
mcp:
  - my-service
```

Only the MCPs a project names are used there. What the LLM makes is saved in the project folder `my-service/`.

A card that has its own command or address counts as it is: the file is only used when the card says nothing itself.

## Keys

Don't write a key into the file. Save it under **[[Secrets]]** and write `${secret:<name>}` in `env`, `headers`, `args`
or `url`. The key never lands in a file of the project; the chat fills it in.

## The files that come with the app

Blender, Unity, Unreal Engine, Godot, OpenSCAD, FreeCAD and Higgsfield come as files in `data/mcp/` (see [[MCP]]).

- A file that is missing is added again at the next start. It does nothing unless a project names it.
- A file that is there is only replaced when a new version of the app brings a higher `version:` number for it.
  So if you change one of these files, an update can replace your change. To keep your own version for good,
  copy the file under a new name and use that name in your projects.
- **Download default** in the MCP tab gets these files from the Workspace repository on GitHub right away, with the
  same rule: missing ones are added, and one that is there is only replaced by a higher `version:`. See [[MCP]].

## If it doesn't work

- **The card says "not set up yet".** No file with that name is in `data/mcp/`, or the name is written differently.
- **The chat says a file "is incomplete and is left out".** The file needs `name` and either `command` or `url`.
- **The chat says a file "can't be read and is left out".** The YAML has a mistake; check the indentation.
- **The program is not found.** Install what the MCP server needs and start Workspace again.

## Good to know

- An MCP file makes the app start a program when a chat begins. **Only add MCP files you trust**, as with any program.
- MCPs you add yourself are tested by nobody but you.

See also: [[About MCP|MCP]] · [[MCP connections|Feature-MCP]] · [[Secrets]] · [[Chat|Feature-Chat]]
