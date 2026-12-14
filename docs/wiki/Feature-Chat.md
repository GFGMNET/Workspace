# Chat

Chat inside the project folder — with **any LLM**: Claude (through Claude CLI), a model on your PC or in your network
(LM Studio, Ollama, …), or an LLM service on the internet.
The LLM sees the project's files and — if allowed — creates, changes and deletes files and runs commands; the app shows
the changes right away. Every LLM also gets the project's **skills** and **MCP connections**.

## What you need

The setting `engine:` decides:

- **Claude** (default, `engine: claude`): [Claude CLI](https://docs.claude.com/en/docs/claude-code) installed and
  signed in (`claude` works in a terminal), and an internet connection.
- **Any other LLM** (`engine: llm`): its address (`url:`), the model's name (`model:`), and a token if the LLM needs one
  (`token:`). The LLM has to speak the common chat API (`/v1/chat/completions`) and should support tools — most do
  (LM Studio, Ollama, OpenRouter, …).
- **LM Studio** (`engine: lmstudio`): the same as `llm`, with LM Studio's address as the default. A loaded model **with
  tool support** (the hammer symbol in LM Studio, e.g. a Qwen Coder model) and its server turned on (**Developer → Start
  server**).

![Chat](https://raw.githubusercontent.com/GFGMNET/Workspace/main/docs/screenshots/chat.png)

| | |
|---|---|
| Stores | `chat` |
| Layout | `chat` |
| Definition | `data/features/chat.yaml` |

## Add it to a project

With Claude:

```yaml
chat:
  permissions: ask
```

With any other LLM:

```yaml
chat:
  engine: llm                         # claude (default), llm or lmstudio
  url: https://openrouter.ai/api/v1   # the LLM's address
  model: <the model's name, as the LLM lists it>
  token: ${secret:llm_token}          # only if the LLM needs one
  permissions: ask                    # the same for every LLM
```

The token is entered under **Settings → Secrets** with the name `llm_token`. It never stands in `project.yaml` or in
any other file of the project. A second LLM with another token uses another name (`${secret:llm_token_2}`).

Or click **+ Feature** in the project's tab row.

## The definition

This is the starter definition. Change it under **Features** in the app, or in the file, and every project that uses it follows.

```yaml
# Chat inside the project folder: with Claude CLI (default), or with any LLM by its address:
#   engine: llm, url: <address>, model: <name>, token: ${secret:llm_token} (only if the LLM needs one)
# permissions: ask (asks before changing files) | auto (may edit files) | read-only
# A project can override any of this, e.g.  chat: { permissions: auto }
name: Chat
icon: chat
stores: chat
layout: chat
permissions: ask
context: [wiki, knowledge]
```

## Settings

Every setting can also be set **for one project only**, under the feature key in that project's `project.yaml`.

| Setting | What it does | Default |
|---|---|---|
| `name` | Name shown on the tab | from the key |
| `icon` | Tab icon: book, lightbulb, image, folder, puzzle, plug, chat, kanban, calendar, users, map, diagram, contact, server, table, list, cards, file, terminal, issue | by layout |
| `search` | Show the search box | false |
| `new_item` | Label of the **+ New** button | Chat |
| `aliases` | Other keys in project.yaml that mean this feature | none |
| `engine` | Who answers: `claude` (Claude CLI), `llm` (any LLM by `url:`, `model:`, `token:`) or `lmstudio` | `claude` |
| `url` | For `llm` and `lmstudio`: the LLM's address, with or without `/v1` at the end | `lmstudio`: `http://127.0.0.1:1234`; `llm`: required |
| `token` | For `llm` and `lmstudio`: the token, as a secret (`${secret:llm_token}`) | none |
| `permissions` | `ask` — asks in the chat before changing files or running commands (**Allow** · **Always allow in this chat** · **Don't allow**) · `auto` — may change files (commands still ask) · `read-only` — only reads. The same for every LLM. MCP tools always ask (unless allowed always). | `ask` |
| `allowed_tools` | Claude only: tools always allowed, e.g. `[Read, Grep, "Bash(git status)"]` | none |
| `context` | Features the LLM should look at first, e.g. `[wiki, knowledge]` | none |
| `instructions` | Extra instructions sent with the first message | none |
| `model` | With `claude`: the Claude model alias, e.g. `sonnet`. With `llm` and `lmstudio`: the model's name (required) | Claude CLI default |
| `folder` | Where conversations are saved | `chats` |

## Requirements

- Claude: Claude CLI installed and signed in once (`claude` in a terminal). The chat shows the CLI version, or *Claude CLI not found*.
- Any other LLM: the chat shows `LLM · <model>` (or `LM Studio · <model>`); hover it to see the address.

## How it works

- **Claude:** each message runs `claude -p` in the project folder (streamed), with `--resume` to continue the
  conversation and `--mcp-config .mcp.json` when the project has MCP connections. Claude CLI loads the skills itself.
- **Any other LLM:** the app sends the conversation to the LLM (`/v1/chat/completions`, streamed, with the token as
  `Authorization: Bearer …`) together with:
  - its own tools: read, create/change, delete and list files in the project folder, and run commands there (deleted
    files go to the project's `.trash` folder);
  - the tools of the project's **MCP connections**: the app starts each server (or reaches it by its `url`) for the
    answer and stops it again afterwards — local servers (`stdio`) and remote ones (`http`, and the older `sse`). A server that needs a login (e.g. Higgsfield) gets the
    app's own login: the chat shows a link and the browser opens the login page once; the app keeps the login as a
    secret (`mcp-login.<name>`) and renews it;
  - the **pictures** an MCP tool sends (e.g. Blender screenshots, OpenSCAD renders), as pictures. A model that can't
    take pictures gets a short note instead, and the chat goes on;
  - the list of the project's **skills**: the LLM reads a skill's `SKILL.md` when a task fits it.

## Any other LLM: good to know

- If the LLM can't be reached, the model is unknown or the token is missing or wrong, the chat says so clearly.
- A model on another computer: put its address in `url:` (e.g. `http://192.168.1.20:1234`). LM Studio and Ollama have
  **no password** — do this only in your own network.
- Small models sometimes don't use the tools and just answer with text. Use a model with tool support. On a weak PC
  answers can be slow.

## On disk

```
projects/<project>/chats/
  2026-11-16-summarise-this-project.json
```

## Tips

- Set permissions per project — e.g. `auto` for a scratch project, `read-only` for client data.

See also: [[Features]] · [[Building Blocks|Building-Blocks]] · [[Projects]] · [[LLM]]

## While the LLM works
- You can go to another page while the LLM answers. It keeps working; come back to the chat to see the answer so far and any question it is waiting for.
- **Stop** stops it.
- **Always allow in this chat** counts at once: the LLM isn't asked again for that tool, not even later in the same answer (e.g. each website it reads).
