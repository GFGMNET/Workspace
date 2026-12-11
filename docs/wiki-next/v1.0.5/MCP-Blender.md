# MCP: Blender

The LLM of the chat builds things in Blender for you, from the project's chat. Example: *"Build me a Medieval Tavern in Blender, use Low Poly"*.

## What you need

- **Blender** (3.0 or newer), open on this PC.
- **Blender MCP** (free): the add-on `addon.py` from https://github.com/ahujasid/blender-mcp, and its MCP server, which the app starts with `uvx blender-mcp`.
- **uv** (it runs the MCP server): https://docs.astral.sh/uv/ — after installing, `uvx --version` works in a terminal.
- The [[Chat|Feature-Chat]] feature in the project, with any LLM that can use tools — Claude CLI signed in, or any other LLM by its address (see [[LLM]]).

## Connect Blender

1. Download `addon.py` from the Blender MCP page.
2. In Blender: **Edit → Preferences → Add-ons → Install…**, choose `addon.py`, tick **Interface: Blender MCP**.
3. In Blender's 3D view press **N** → tab **BlenderMCP** → **Connect to Claude**. Keep Blender open.

## Switch it on

The project needs the [[MCP|Feature-MCP]] feature: **+ Feature → MCP** in the project's tab row.

1. Open the project's **MCP** tab → **New connection**, enter the name `blender` and save. Nothing else has to be filled in:
   the card says **from the MCP folder**, because the rest comes from the file `data/mcp/blender.yaml`, which comes with the app.
   You can also write the name in `project.yaml`:

   ```yaml
   mcp:
     - blender
   ```

2. Open the **Chat** tab and write what you want. The app gives the LLM the Blender MCP and tells it to keep
   the `.blend` files and exports in the folder **`blender/`** of your project.

The chat asks before the LLM uses the Blender tools (unless the chat's `permissions:` say otherwise).

## Example for the chat

> Build me a Medieval Tavern in Blender, use Low Poly

The LLM works in Blender; the files land in `blender/` of your project. The app itself shows no extra screen for it.

The LLM can also take screenshots of the scene to check its work. With an LLM other than Claude, that needs a model that
can take pictures (e.g. Gemma 3 or Qwen-VL in LM Studio); another model still builds, but without looking.

## If it doesn't work

- Blender (or its MCP part) is not open/connected → the Blender tools answer with an error in the chat. Connect it and ask again.
- `uvx` / the program is not found → install it (see *What you need*) and start Workspace again.
- Blender MCP lets the LLM run Python code inside Blender — it can do anything Blender can do on your PC. Allow its tools only in chats you trust.

## Coming from 1.0.1?

There you ticked **Blender** under *Manage → MCP* (`programs:` in `project.yaml`). The first start of 1.0.2 moves the name
under `mcp:` by itself; you don't have to do anything. To switch Blender off in a project, delete its card in the MCP tab.

See also: [[About MCP|MCP]] · [[MCP connections|Feature-MCP]] · [[Add your own MCP|MCP-Add-your-own]] · [[Chat|Feature-Chat]]
