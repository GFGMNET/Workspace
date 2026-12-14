# MCP: Unreal

The LLM of the chat builds things in Unreal for you, from the project's chat. Example: *"Build me a medieval market square in Unreal, use Low Poly"*.

## What you need

- **Unreal Engine 5.8** or newer, with Epic's own **Unreal MCP** plugin (it comes with the editor; Epic marks it *experimental*).
- The [[Chat|Feature-Chat]] feature in the project, with any LLM that can use tools — Claude CLI signed in, or any other LLM by its address (see [[LLM]]).
- Written for Unreal Engine 5.8.

## Connect Unreal

1. In the Unreal Editor: **Edit → Plugins**, search **Unreal MCP** (`ModelContextProtocol`), switch it on, restart the editor.
2. It starts with the editor and listens on `http://127.0.0.1:8000/mcp` (the app uses this address). Keep the editor open.

## Switch it on

The project needs the [[MCP|Feature-MCP]] feature: **+ Feature → MCP** in the project's tab row.

1. Open the project's **MCP** tab → **New connection**, enter the name `unreal` and save. Nothing else has to be filled in:
   the card says **from the MCP folder**, because the rest comes from the file `data/mcp/unreal.yaml`, which comes with the app.
   You can also write the name in `project.yaml`:

   ```yaml
   mcp:
     - unreal
   ```

2. Open the **Chat** tab and write what you want. The app gives the LLM the Unreal MCP and tells it to keep
   the Unreal project in the folder **`unreal/`** of your project.

The chat asks before the LLM uses the Unreal tools (unless the chat's `permissions:` say otherwise).

## Example for the chat

> Build me a medieval market square in Unreal, use Low Poly

The LLM works in Unreal; the files land in `unreal/` of your project. The app itself shows no extra screen for it.

## If it doesn't work

- Unreal (or its MCP part) is not open/connected → the Unreal tools answer with an error in the chat. Connect it and ask again.
- `uvx` / the program is not found → install it (see *What you need*) and start Workspace again.
- Unreal MCP is experimental and can change between Unreal versions.

## Coming from 1.0.1?

There you ticked **Unreal** under *Manage → MCP* (`programs:` in `project.yaml`). The first start of 1.0.2 moves the name
under `mcp:` by itself; you don't have to do anything. To switch Unreal off in a project, delete its card in the MCP tab.

See also: [[About MCP|MCP]] · [[MCP connections|Feature-MCP]] · [[Add your own MCP|MCP-Add-your-own]] · [[Chat|Feature-Chat]]
