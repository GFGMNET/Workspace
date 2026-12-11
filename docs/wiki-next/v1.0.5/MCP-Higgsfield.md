# MCP: Higgsfield

Claude makes images and videos with Higgsfield for you, from the project's chat.

**Only with Claude CLI for now:** Higgsfield needs a sign-in, and that sign-in runs through Claude CLI. A chat with any
other LLM says that Higgsfield can't be used (the app can't sign in to it yet). Example: *"Make me a 5-second video of a medieval tavern at night with Higgsfield"*.

Higgsfield is an online service (https://higgsfield.ai), not a program on your PC.

## What you need

- A **Higgsfield account with a paid subscription**. Every image or video takes credits from your plan.
- [Claude CLI](https://docs.claude.com/en/docs/claude-code) installed and signed in.
- The [[MCP|Feature-MCP]] feature and the [[Chat|Feature-Chat]] feature in the project.

No API key is needed: you sign in with your Higgsfield account.

## Switch it on

1. Open the project's **MCP** tab → **New connection**, enter the name `higgsfield` and save. Nothing else has to be filled in:
   the card says **from the MCP folder**, because the rest comes from the file `data/mcp/higgsfield.yaml`, which comes with the app.
   You can also write the name in `project.yaml`:

   ```yaml
   mcp:
     - higgsfield
   ```

## Sign in to Higgsfield (once)

Higgsfield asks you to sign in with your Higgsfield account in the browser. The chat in the app can't show that sign-in,
so you do it once in a terminal:

1. In the project: **gear (Manage project)** → **Copy Claude CLI command**.
2. Paste it into a terminal and press Enter. Claude CLI starts in the project folder. It asks once whether to trust the
   project's MCP servers: say yes.
3. Type `/mcp`, choose **higgsfield** and follow the sign-in in the browser.
4. Close the terminal.

## Use it

Open the **Chat** tab and write what you want. The app gives Claude the Higgsfield MCP and tells it to keep
the images and videos in the folder **`higgsfield/`** of your project.

Claude asks before it uses the Higgsfield tools (unless the chat's `permissions:` say otherwise). Each use can cost credits.

## Example for the chat

> Make me a 5-second video of a medieval tavern at night with Higgsfield

Higgsfield also keeps everything it makes in your **Assets** on higgsfield.ai.

## Good to know

- What you write in the chat, and pictures you use as a start, go to Higgsfield.
- Higgsfield sets no limit for what Claude spends. Keep an eye on your credits, and leave the chat's `permissions:` on `ask`.
- To use your own picture as a start, ask Claude to open Higgsfield's upload window. Claude can't hand a file from the chat to Higgsfield.

## If it doesn't work

- **Claude has no Higgsfield tools, or says Higgsfield needs a sign-in.** The sign-in is missing or has run out: do *Sign in to Higgsfield* again.
- **"MCP HTTP exchange failed".** Ask again. If it stays, sign in again.
- **The card says "not set up yet".** The name has to be exactly `higgsfield`, and the file `data/mcp/higgsfield.yaml` has to be there (it comes back at the next start of the app if it is missing).
- **Higgsfield says you have no credits or no plan.** Check your subscription on higgsfield.ai.

See also: [[About MCP|MCP]] · [[MCP connections|Feature-MCP]] · [[Add your own MCP|MCP-Add-your-own]] · [[Chat|Feature-Chat]]
