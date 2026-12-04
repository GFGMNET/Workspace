# Plan: Higgsfield

**Released in 1.0.2** (4 Dec 2026) · was **Ready 2 Deploy** (approved by the maintainer 2026-12-01).

## 1) Name

Higgsfield

## 2) Planned release version

1.0.2 (maintainer, 1 Dec 2026: after the MCP rework, before this release is closed).

## 3) Feasible? Checked per function, with the result

| part | desc | state | suggestion |
|---|---|---|---|
| Project | MCP Higgsfield is connected in a project | not checked — no checks for MCPs (decision 5) | — |
| Higgsfield | the Claude CLI makes images and videos in Higgsfield through MCP | not checked — no checks for MCPs (decision 5) | — |

Checked: 0 · Unchecked: 2 (no checks for MCPs, decision 5) · Failed: 0

Read on 1 Dec 2026, nothing was run: Higgsfield's help pages
([connect an AI agent](https://higgsfield.ai/creator-hub/help-center/integrations/how-do-i-connect-higgsfield-to-ai-agent),
[MCP](https://higgsfield.ai/mcp)) and Claude Code's help page on [MCP](https://code.claude.com/docs/en/mcp).

## 4) Description

The maintainer, 1 Dec 2026:

- An MCP for Higgsfield (https://higgsfield.ai/). It has to work inside the app.
- After the MCP rework is complete, create the YAML file for Higgsfield.
- What is really needed is the YAML file, the plan and the documentation. The documentation holds all requirements.

In a project, MCP Higgsfield is connected. Someone writes in the chat, e.g. "Make me a 5-second video of a medieval tavern
at night with Higgsfield", and the Claude CLI does it in Higgsfield through MCP. The app itself doesn't need to show
feedback. (Same as the Blender plan; the example sentence is Claude's.)

## 5) Open points, only about this feature

None. The maintainer approved the two suggestions on 1 Dec 2026; they are decisions 14 and 15 now.

## 6) Decisions, only about this feature

| id | decision |
|---|---|
| 1 | The name of an MCP is the name of the program it uses: "Higgsfield". |
| 2 | For MCPs, the existing solution is used if possible: Higgsfield's own MCP server at `https://mcp.higgsfield.ai/mcp`. No own MCP server is written for it (maintainer, 1 Dec 2026: the code written that day is obsolete). |
| 3 | No test phase for the MCP; instead a wiki article: what is needed and how to connect Higgsfield and the app. |
| 4 | The MCP is a YAML file in the MCP folder, and a project names it under its feature MCP: `mcp:` with `higgsfield` in it (plan [MCP-YAML](MCP-YAML.md)). |
| 5 | For MCPs only: no checks in point 3 and no test phase; an MCP plan can be Ready 2 Deploy without checks (2026-11-20). |
| 7 | No own beta for an MCP: it goes out with the release of its version (2026-11-20). |
| 9 | Every result of the MCP is saved in the Workspace project (its folder) — for all MCPs (2026-11-20). |
| 10 | How: the app tells Claude in every chat with this MCP to keep the images and videos in the folder `higgsfield/` of the project (decision 15). |
| 12 | Higgsfield is separate from the MCP rework and comes after it (maintainer, 1 Dec 2026). |
| 13 | What is needed: the YAML file, the plan and the documentation; the documentation holds all requirements (maintainer, 1 Dec 2026). |
| 14 | The file comes with the app, like the six: `app/starter/mcp/higgsfield.yaml` (open point 1, approved 1 Dec 2026). |
| 15 | The two sentences in the file: `keep: the images and videos it makes` and `example: Make me a 5-second video of a medieval tavern at night with Higgsfield` (open point 2, approved 1 Dec 2026). |

## 7) Risks

| id | risk | suggestion |
|---|---|---|
| 1 | Not checked (decision 5): whether it works is only seen when it is used. | The wiki article says what is needed and how to connect (decision 3). |
| 2 | Sign-in. Higgsfield's server wants a sign-in with the Higgsfield account in the browser. The chat in the app can't show that sign-in: it has to be done once in a terminal, in the project folder. Whether the chat then uses that sign-in was only read in Claude Code's help page, not tried. | The wiki article gives the steps. It is the first thing to try when someone uses it. |
| 3 | It costs money: Higgsfield needs a paid subscription, and every image or video takes credits from the plan. Higgsfield has no limit of its own for what an agent spends. | The chat's permission questions stay on (Claude asks before a tool is used, unless allowed). The wiki article says it. |
| 4 | Higgsfield's MCP server is someone else's service; it can change, cost more or stop. Higgsfield's help page names its own command-line tool as the way for Claude Code; its MCP page says the MCP server works with Claude Code too. | Decision 2 ("if possible"): if it stops working, a new plan. |
| 5 | Higgsfield keeps every result in the Assets of the account. Saving it in the project too depends on Claude downloading the file; the help pages don't say how the server hands the files over. | The note to Claude (decision 10). Seen when used. |
| 6 | What is written in the chat, and pictures used as a start, go to Higgsfield — an online service, not a program on this PC like the other six. | The wiki article says it. |

## 8) Detail workflow

### 8a) Flow diagram

```mermaid
flowchart TD
  A[Once: sign in to Higgsfield with the Claude CLI in a terminal] --> B[Project: mcp: with higgsfield in it]
  B --> C[Chat: the app starts the Claude CLI]
  C --> D[The app adds the MCP server higgsfield from data/mcp/higgsfield.yaml]
  D --> E[Higgsfield makes what was asked]
  E --> F[Claude keeps the images and videos in higgsfield/ of the project]
```

### 8b) The YAML file

```yaml
# data/mcp/higgsfield.yaml
name: Higgsfield
transport: http
url: https://mcp.higgsfield.ai/mcp
keep: the images and videos it makes
example: Make me a 5-second video of a medieval tavern at night with Higgsfield
```

In a project:

```yaml
mcp:
  - higgsfield
```

### 8c) How it is done

| id | desc |
|---|---|
| 1 | Nothing in the program changes: the app reads the MCPs from the files in `data/mcp/` (plan MCP-YAML). |
| 2 | The file `app/starter/mcp/higgsfield.yaml` comes with the app (decision 14) and is added to `data/mcp/` at the start. |
| 3 | The test that lists the files that come with the app (`tests/contract/programs.test.js`) gets `higgsfield.yaml` as the seventh. |
| 4 | **Required** — wiki article "MCP: Higgsfield" (decision 3) in `docs/wiki-next/v1.0.2/`: what is needed (a Higgsfield account with a paid subscription, the Claude CLI), how to connect (the one-time sign-in in a terminal, the connection `higgsfield` in the project), what to write in the chat, what it costs, where the files go. Linked in the sidebar, on the page MCP and on Home. |
| 5 | Docs: DESIGN.md, REQUIREMENTS.md, readme-next, release notes `docs/releases/v1.0.2.md`. |
| 6 | No own beta (decision 7): goes out with the release 1.0.2, with your OK. |
