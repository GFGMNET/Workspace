# MCP: OpenSCAD

The LLM of the chat builds things in OpenSCAD for you, from the project's chat. Example: *"Build me a wall bracket for a 30 mm pipe in OpenSCAD, ready for 3D printing"*.

## What you need

- **OpenSCAD** 2021.01 or newer, installed on this PC (it doesn't have to be open).
- **uv** (the app starts the MCP server with `uvx openscad-mcp`): https://docs.astral.sh/uv/
- The [[Chat|Feature-Chat]] feature in the project, with any LLM that can use tools — Claude CLI signed in, or any other LLM by its address (see [[LLM]]).

## Connect OpenSCAD

Nothing to do in OpenSCAD. If OpenSCAD is not found, set the environment variable `OPENSCAD_PATH` to the
OpenSCAD program (e.g. `C:\Program Files\OpenSCAD\openscad.exe`) and start Workspace again.
The MCP lets the LLM look at pictures of the model it built and fix it. With an LLM other than Claude, that needs a
model that can take pictures (e.g. Gemma 3 or Qwen-VL in LM Studio); another model still builds, but without looking.

## Switch it on

The project needs the [[MCP|Feature-MCP]] feature: **+ Feature → MCP** in the project's tab row.

1. Open the project's **MCP** tab → **New connection**, enter the name `openscad` and save. Nothing else has to be filled in:
   the card says **from the MCP folder**, because the rest comes from the file `data/mcp/openscad.yaml`, which comes with the app.
   You can also write the name in `project.yaml`:

   ```yaml
   mcp:
     - openscad
   ```

2. Open the **Chat** tab and write what you want. The app gives the LLM the OpenSCAD MCP and tells it to keep
   the `.scad` models and STL files in the folder **`openscad/`** of your project.

The chat asks before the LLM uses the OpenSCAD tools (unless the chat's `permissions:` say otherwise).

## Example for the chat

> Build me a wall bracket for a 30 mm pipe in OpenSCAD, ready for 3D printing

The LLM works in OpenSCAD; the files land in `openscad/` of your project. The app itself shows no extra screen for it.

## If it doesn't work

- OpenSCAD (or its MCP part) is not open/connected → the OpenSCAD tools answer with an error in the chat. Connect it and ask again.
- `uvx` / the program is not found → install it (see *What you need*) and start Workspace again.
- openscad-mcp is a community project; it can change.

## Coming from 1.0.1?

There you ticked **OpenSCAD** under *Manage → MCP* (`programs:` in `project.yaml`). The first start of 1.0.2 moves the name
under `mcp:` by itself; you don't have to do anything. To switch OpenSCAD off in a project, delete its card in the MCP tab.

See also: [[About MCP|MCP]] · [[MCP connections|Feature-MCP]] · [[Add your own MCP|MCP-Add-your-own]] · [[Chat|Feature-Chat]]
