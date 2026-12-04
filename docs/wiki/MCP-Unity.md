# MCP: Unity

Claude builds things in Unity for you, from the project's chat. Example: *"Build me a small medieval village scene in Unity, use Low Poly"*.

## What you need

- **Unity** 2021.3 or newer, open with your project.
- **MCP for Unity** (free, MIT, https://github.com/CoplayDev/unity-mcp — not made by Unity Technologies).
- **Python 3.10+** and **uv** (https://docs.astral.sh/uv/).
- The [[Chat|Feature-Chat]] feature in the project, and Claude CLI signed in.

## Connect Unity

1. In Unity: **Window → Package Manager → + → Add package from git URL…** and paste
   `https://github.com/CoplayDev/unity-mcp.git?path=/MCPForUnity#main`.
2. **Window → MCP for Unity** → start the server. It listens on `http://localhost:8080/mcp` (the app uses this address).
3. Keep Unity open.

## Switch it on

The project needs the [[MCP|Feature-MCP]] feature: **+ Feature → MCP** in the project's tab row.

1. Open the project's **MCP** tab → **New connection**, enter the name `unity` and save. Nothing else has to be filled in:
   the card says **from the MCP folder**, because the rest comes from the file `data/mcp/unity.yaml`, which comes with the app.
   You can also write the name in `project.yaml`:

   ```yaml
   mcp:
     - unity
   ```

2. Open the **Chat** tab and write what you want. The app gives Claude the Unity MCP and tells it to keep
   the Unity project in the folder **`unity/`** of your project.

Claude asks before it uses the Unity tools (unless the chat's `permissions:` say otherwise).

## Example for the chat

> Build me a small medieval village scene in Unity, use Low Poly

Claude works in Unity; the files land in `unity/` of your project. The app itself shows no extra screen for it.

## If it doesn't work

- Unity (or its MCP part) is not open/connected → the Unity tools answer with an error in the chat. Connect it and ask again.
- `uvx` / the program is not found → install it (see *What you need*) and start Workspace again.
- MCP for Unity lets Claude change scenes, scripts and assets of the open project.

## Coming from 1.0.1?

There you ticked **Unity** under *Manage → MCP* (`programs:` in `project.yaml`). The first start of 1.0.2 moves the name
under `mcp:` by itself; you don't have to do anything. To switch Unity off in a project, delete its card in the MCP tab.

See also: [[About MCP|MCP]] · [[MCP connections|Feature-MCP]] · [[Add your own MCP|MCP-Add-your-own]] · [[Chat|Feature-Chat]]
