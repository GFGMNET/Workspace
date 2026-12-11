# Workspace

One workspace for very different projects. A project's `project.yaml` says **which features** it has, and `features/*.yaml` says **what they mean**. There is no database; everything is plain files. It works with **any LLM** — Claude CLI, or any other LLM by its address: you can chat inside a project, and skills, MCP connections and a workspace MCP server are included.

![Workspace home](docs/screenshots/home.png)

**Version 1.0** is a complete rebuild in Rust: about 10 MB instead of 157 MB, faster, and far fewer security updates, because it uses the browser engine of your system (WebView2 on Windows, WebKitGTK on Linux). The old app (0.x, Electron) is retired — [moving from 0.x](https://github.com/GFGMNET/Workspace/wiki/Moving-to-1.0).

## Download and start

Download the zip for your system from the [latest release](https://github.com/GFGMNET/Workspace/releases/latest), unzip it into a folder of its own and start it:

| System | Download | Start |
|---|---|---|
| Windows 11 (x64) | `workspace-v…-windows-x64.zip` | double-click **Workspace.exe** |
| Linux (x64) | `workspace-v…-linux-x64.zip` | `./workspace` |
| Linux server without a desktop | the Linux zip | `./workspace-server` (then open http://localhost:4321) |

- **Not supported:** Windows 10, macOS, ARM computers (e.g. Raspberry Pi), older Linux (e.g. Ubuntu 22.04, Debian 12). Linux needs glibc 2.39 or newer (e.g. Ubuntu 24.04, Mint 22, Debian 13, Fedora 40, up-to-date Arch — full list in the FAQ), and WebKitGTK 4.1 for the window (most desktops have it).
- **Windows** shows a warning until you trust the project's own signing certificate once — [how to trust it](https://github.com/GFGMNET/Workspace/wiki/Signing-certificate) · [Code signing policy](CODE-SIGNING-POLICY.md).
- On the first start a `data/` folder is created next to the program for your projects. The home page offers to add the example projects.
- **Updating:** the app checks GitHub once a week and offers new versions with one click (*Update now*). Before updating, back up your `data/` folder — [Backup](https://github.com/GFGMNET/Workspace/wiki/Backup). By hand: replace everything **except the `data/` folder**.
- **Working together** (since 1.0.4): several people in the same project and the same file at the same time, each with their own Workspace, on a folder shared any way you like — [how to set it up](https://github.com/GFGMNET/Workspace/wiki/Working-together).
- The chat feature needs an LLM: [Claude CLI](https://docs.claude.com/en/docs/claude-code) installed and signed in (`claude` in a terminal), or any other LLM by its address — [Chat](https://github.com/GFGMNET/Workspace/wiki/Feature-Chat).

## Upcoming changes

| What | Version | Wiki |
|---|---|---|
| **Any LLM** — the chat works with any LLM by its address, model and token; every LLM gets the tools, skills and MCPs | 1.0.4.1 | [Chat](https://github.com/GFGMNET/Workspace/wiki/Feature-Chat) |

Ideas you can vote for: [Vote for features](https://github.com/GFGMNET/Workspace/wiki/Vote-for-features). What came with each version: [releases](https://github.com/GFGMNET/Workspace/releases).

## How it works

```yaml
# data/projects/test/project.yaml
name: test
wiki:
  - a wiki page
knowledge:
  - a knowledge base
gallery:
  - a picture gallery
```

```yaml
# data/features/wiki.yaml  — defined once, used by every project that says "wiki:"
name: Wiki
stores: markdown
layout: pages
search: true
```

Each feature key becomes a tab on the project page. The content lives in the project folder (`projects/test/wiki/a-wiki-page.md`, …), so you can edit it in any editor or have an LLM edit it.

**Building blocks:** pages · cards · list · journal · book · sticky notes · board · blog · picture and video grid · files · scripts (code editor) · table · kanban · calendar · org chart · offline map (your own image with pins) · Mermaid diagrams · chat with Claude CLI or LM Studio · ComfyUI · Version Control (Git, SVN).

Every project also has an **Overview** (with its own dashboard), an **Explorer** with all its files, and an **editor** for every file of the project (the switch **Project / Files**: two files side by side, maximize, nothing to install). The gear icon (**Manage**) holds the project folder (copy path, Claude CLI command), rename, features, templates, archive and delete. Tabs that don't fit go into **More**. A project can live in an existing folder (`location:`), so the workspace can even manage itself: see the example *Workspace (development)*.

**Also:** projects can be renamed, archived and saved as **templates**; the home page shows what's **coming up in all projects**; API keys and passwords are kept as encrypted **secrets** (`${secret:name}` in YAML); the desktop app has a **tray icon, reminders** and can start with the computer.

**Starter features:** wiki, knowledge, gallery, files, scripts, skills, mcp, chat, tasks, calendar, team, map, diagrams, contacts, devices, issue (GitHub or Forgejo issues; older projects may say `github`); ticketsystem (GLPI 11); comfyui; version-control. Deleted ones come back with *Features → Restore built-in features*. You can add your own under *Features → New feature*, by copying a YAML file, or by asking Claude.

| | |
|---|---|
| ![Wiki](docs/screenshots/wiki.png) | ![Kanban](docs/screenshots/kanban.png) |
| ![Map](docs/screenshots/map.png) | ![Chat](docs/screenshots/chat.png) |
| ![Features](docs/screenshots/features.png) | ![Diagram, dark mode](docs/screenshots/diagram-dark.png) |

## LLM (Claude CLI or any other)

- **Chat tab:** the project's LLM works inside the project folder — Claude CLI (`claude`), or any other LLM by its address (`chat: { engine: llm, url: …, model: …, token: ${secret:llm_token} }`). It asks in the chat before it changes files or runs commands (*Allow*, *Always allow in this chat*, *Don't allow*); it keeps working when you go to another page, and *Stop* stops it. Permissions are set per project in `project.yaml`:
  ```yaml
  chat:
    permissions: ask    # ask | auto | read-only
  ```
- **Skills** are written to `skills/<name>/SKILL.md` and **MCP connections** to `.mcp.json` — open standards that every LLM of the chat uses. Claude CLI picks both up when started in the project folder (*Manage → Copy Claude CLI command*; the app keeps a copy of the skills in `.claude/skills/` for it); any other LLM gets them from the app.
- **MCPs from the MCP folder:** one YAML file per MCP in `data/mcp/`. Blender, Unity, Unreal Engine, Godot, OpenSCAD, FreeCAD and Higgsfield come with the app; a file you add yourself is a new MCP without an update of the app. A project names the ones it uses under its MCP feature (`mcp: [blender]`); what the LLM makes with them is saved in the project ([MCP](https://github.com/GFGMNET/Workspace/wiki/MCP), [Add your own MCP](https://github.com/GFGMNET/Workspace/wiki/MCP-Add-your-own)).
- **Skills from the Skills folder:** a skill for more than one project is a folder in `data/skills/` with its `SKILL.md`. A project that names it (`skills: [release]`) gets a copy; a change in the folder arrives in the project, unless you changed the skill there ([Add your own skill](https://github.com/GFGMNET/Workspace/wiki/Skills-Add-your-own)).
- **Download default:** a button in the MCP tab and in the Skills tab gets the default MCPs and skills from this repository, without waiting for a new version of the app.
- **Workspace MCP server:** lets an LLM list, create and edit projects from anywhere. The program is its own MCP server; the home page shows the exact command for your folder, e.g. with Claude CLI:
  ```
  claude mcp add project-workspace --scope user -- "C:\path\to\Workspace.exe" mcp
  ```

## More

- **New here?** [Getting started](docs/GETTING-STARTED.md) · [Wiki](https://github.com/GFGMNET/Workspace/wiki) · [What's new in each version](https://github.com/GFGMNET/Workspace/releases)
- Full design: [docs/DESIGN.md](docs/DESIGN.md) · the Rust rebuild: [docs/MIGRATION-RUST.md](docs/MIGRATION-RUST.md)
- Requirements and their status: [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md)
- Security, reporting a vulnerability: [SECURITY.md](SECURITY.md) · [Code signing policy](CODE-SIGNING-POLICY.md)
- Bugs: first [Known bugs](https://github.com/GFGMNET/Workspace/wiki/Known-bugs) / [Known hiccups](https://github.com/GFGMNET/Workspace/wiki/Known-hiccups), then [Issues](https://github.com/GFGMNET/Workspace/issues) · Ideas: **[vote for features](https://github.com/GFGMNET/Workspace/wiki/Vote-for-features)** (👍 / 👎) or the form [New idea](https://github.com/GFGMNET/Workspace/issues/new?template=new-idea.yml) · Security problems: privately (Security tab → Report a vulnerability) · [Known security issues](https://github.com/GFGMNET/Workspace/wiki/Known-security-issues)
- Tests: `npm test` (unit checks), `npm run test:contract` (API contract, run against the Rust version), `npm run test:yaml`
- Settings (environment variables): `PORT` (default 4321), `CLAUDE_COMMAND` (default `claude`)

Bundled for offline use: Mermaid (MIT) for diagrams, highlight.js (BSD-3-Clause) for syntax colours and Monaco (MIT) for the editor in `app/public/vendor/`.
