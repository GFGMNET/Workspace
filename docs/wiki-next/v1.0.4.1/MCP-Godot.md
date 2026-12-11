# MCP: Godot

The LLM of the chat builds things in Godot for you, from the project's chat. Example: *"Build me a small medieval village level in Godot, use Low Poly"*.

## What you need

- **Godot 4.7** or newer, open with your project.
- **Godot AI** (free, MIT, https://github.com/hi-godot/godot-ai): the add-on in `addons/godot_ai/` of your Godot project.
- **uv** (it runs Godot AI's server; the app starts it with `uvx godot-ai attach`): https://docs.astral.sh/uv/
- The [[Chat|Feature-Chat]] feature in the project, with any LLM that can use tools — Claude CLI signed in, or any other LLM by its address (see [[LLM]]).

## Connect Godot

1. Copy the Godot AI add-on into `addons/godot_ai/` of your Godot project (or install it from the Asset Library).
2. **Project → Project Settings → Plugins** → switch **Godot AI** on. Keep Godot open.

## Switch it on

The project needs the [[MCP|Feature-MCP]] feature: **+ Feature → MCP** in the project's tab row.

1. Open the project's **MCP** tab → **New connection**, enter the name `godot` and save. Nothing else has to be filled in:
   the card says **from the MCP folder**, because the rest comes from the file `data/mcp/godot.yaml`, which comes with the app.
   You can also write the name in `project.yaml`:

   ```yaml
   mcp:
     - godot
   ```

2. Open the **Chat** tab and write what you want. The app gives the LLM the Godot MCP and tells it to keep
   the Godot project in the folder **`godot/`** of your project.

The chat asks before the LLM uses the Godot tools (unless the chat's `permissions:` say otherwise).

## Example for the chat

> Build me a small medieval village level in Godot, use Low Poly

The LLM works in Godot; the files land in `godot/` of your project. The app itself shows no extra screen for it.

## If it doesn't work

- Godot (or its MCP part) is not open/connected → the Godot tools answer with an error in the chat. Connect it and ask again.
- `uvx` / the program is not found → install it (see *What you need*) and start Workspace again.
- Godot AI is a community project (there is no official Godot MCP); it can change.

## Coming from 1.0.1?

There you ticked **Godot** under *Manage → MCP* (`programs:` in `project.yaml`). The first start of 1.0.2 moves the name
under `mcp:` by itself; you don't have to do anything. To switch Godot off in a project, delete its card in the MCP tab.

See also: [[About MCP|MCP]] · [[MCP connections|Feature-MCP]] · [[Add your own MCP|MCP-Add-your-own]] · [[Chat|Feature-Chat]]
