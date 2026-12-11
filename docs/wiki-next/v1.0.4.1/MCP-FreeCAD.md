# MCP: FreeCAD

The LLM of the chat builds things in FreeCAD for you, from the project's chat. Example: *"Build me a mounting plate 80×40 mm with four M4 holes in FreeCAD and export it as STL"*.

## What you need

- **FreeCAD**, open on this PC.
- **FreeCAD Robust MCP** (Apache-2.0, https://github.com/spkane/freecad-addon-robust-mcp-server): **Python 3.11+**,
  `pip install freecad-robust-mcp`, and the **Robust MCP Bridge** workbench in FreeCAD.
- The [[Chat|Feature-Chat]] feature in the project, with any LLM that can use tools — Claude CLI signed in, or any other LLM by its address (see [[LLM]]).

## Connect FreeCAD

1. In a terminal, once: `freecad-mcp --pair-bridge`.
2. In FreeCAD: workbench **Robust MCP Bridge** → **Start MCP Bridge**. Keep FreeCAD open.
3. The app starts `freecad-mcp` with `FREECAD_MODE=xmlrpc`.

## Switch it on

The project needs the [[MCP|Feature-MCP]] feature: **+ Feature → MCP** in the project's tab row.

1. Open the project's **MCP** tab → **New connection**, enter the name `freecad` and save. Nothing else has to be filled in:
   the card says **from the MCP folder**, because the rest comes from the file `data/mcp/freecad.yaml`, which comes with the app.
   You can also write the name in `project.yaml`:

   ```yaml
   mcp:
     - freecad
   ```

2. Open the **Chat** tab and write what you want. The app gives the LLM the FreeCAD MCP and tells it to keep
   the FreeCAD files (`.FCStd`) and exports in the folder **`freecad/`** of your project.

The chat asks before the LLM uses the FreeCAD tools (unless the chat's `permissions:` say otherwise).

## Example for the chat

> Build me a mounting plate 80×40 mm with four M4 holes in FreeCAD and export it as STL

The LLM works in FreeCAD; the files land in `freecad/` of your project. The app itself shows no extra screen for it.

## If it doesn't work

- FreeCAD (or its MCP part) is not open/connected → the FreeCAD tools answer with an error in the chat. Connect it and ask again.
- `uvx` / the program is not found → install it (see *What you need*) and start Workspace again.
- It can run Python inside FreeCAD and change the FreeCAD files. It is still *beta*.

## Coming from 1.0.1?

There you ticked **FreeCAD** under *Manage → MCP* (`programs:` in `project.yaml`). The first start of 1.0.2 moves the name
under `mcp:` by itself; you don't have to do anything. To switch FreeCAD off in a project, delete its card in the MCP tab.

See also: [[About MCP|MCP]] · [[MCP connections|Feature-MCP]] · [[Add your own MCP|MCP-Add-your-own]] · [[Chat|Feature-Chat]]
