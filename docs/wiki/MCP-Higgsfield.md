# MCP: Higgsfield

The LLM of the chat makes images and videos with Higgsfield for you, from the project's chat — any LLM. Example: *"Make me a 5-second video of a medieval tavern at night with Higgsfield"*.

Higgsfield is an online service (https://higgsfield.ai), not a program on your PC.

## What you need

- A **Higgsfield account with a paid subscription**. Every image or video takes credits from your plan.
- The [[MCP|Feature-MCP]] feature and the [[Chat|Feature-Chat]] feature in the project, with any LLM that can use tools —
  Claude CLI signed in, or any other LLM by its address (see [[LLM]]).

No API key is needed: you log in with your Higgsfield account.

## Switch it on

1. Open the project's **MCP** tab → **New connection**, enter the name `higgsfield` and save. Nothing else has to be filled in:
   the card says **from the MCP folder**, because the rest comes from the file `data/mcp/higgsfield.yaml`, which comes with the app.
   You can also write the name in `project.yaml`:

   ```yaml
   mcp:
     - higgsfield
   ```

## Log in to Higgsfield (once)

Higgsfield asks you to log in with your Higgsfield account in the browser.

- **Any LLM other than Claude:** write any message in the chat. The app sees that Higgsfield needs a login and opens
  Higgsfield's login page in your browser (the chat also shows a link **Log in to higgsfield**). Log in there; the page
  then says *Logged in*. Send your message again. The app keeps the login as a secret (**Settings → Secrets**,
  `mcp-login.higgsfield`) and renews it by itself. To log out, delete that secret.
- **Claude (Claude CLI):** Claude CLI has its own login, which you do once in a terminal:
  1. In the project: **gear (Manage project)** → **Copy Claude CLI command**.
  2. Paste it into a terminal and press Enter. Claude CLI starts in the project folder. It asks once whether to trust the
     project's MCP servers: say yes.
  3. Type `/mcp`, choose **higgsfield** and follow the login in the browser.
  4. Close the terminal.

## Use it

Open the **Chat** tab and write what you want. The app gives the LLM the Higgsfield MCP and tells it to keep
the images and videos in the folder **`higgsfield/`** of your project.

The chat asks before the LLM uses the Higgsfield tools (unless the chat's `permissions:` say otherwise). Each use can cost credits.

## Example for the chat

> Make me a 5-second video of a medieval tavern at night with Higgsfield

Higgsfield also keeps everything it makes in your **Assets** on higgsfield.ai.

## Good to know

- What you write in the chat, and pictures you use as a start, go to Higgsfield.
- Higgsfield sets no limit for what the LLM spends. Keep an eye on your credits, and leave the chat's `permissions:` on `ask`.
- To use your own picture as a start, ask the LLM to open Higgsfield's upload window. The LLM can't hand a file from the chat to Higgsfield.

## If it doesn't work

- **The chat says Higgsfield needs a login.** The login is missing or has run out: click **Log in to higgsfield** in the
  chat (any other LLM), or do the Claude CLI login again (Claude).
- **"MCP HTTP exchange failed".** Ask again. If it stays, log in again.
- **The card says "not set up yet".** The name has to be exactly `higgsfield`, and the file `data/mcp/higgsfield.yaml` has to be there (it comes back at the next start of the app if it is missing).
- **Higgsfield says you have no credits or no plan.** Check your subscription on higgsfield.ai.

See also: [[About MCP|MCP]] · [[MCP connections|Feature-MCP]] · [[Add your own MCP|MCP-Add-your-own]] · [[Chat|Feature-Chat]]
