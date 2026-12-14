# Workspace

One workspace for very different projects. A project's `project.yaml` says **which features** it has, and `features/*.yaml` says **what they mean**. There is no database: everything is plain files. It works with **any LLM** — Claude CLI, or any other LLM by its address — and has its own **editor** for every file of a project.

![Workspace home](https://raw.githubusercontent.com/GFGMNET/Workspace/main/docs/screenshots/home.png)

**Version 1.0** is here: a new program (Rust), small, signed with the project's own certificate, for **Windows 11** and **Linux (x64)**. Coming from 0.x? See [[Moving to 1.0|Moving-to-1.0]].

**New in 1.0.4.1:** the chat works with any LLM (its address, the model, a token if needed), and every LLM gets the project's skills and MCPs — see [[LLM]] and [what's new](https://github.com/GFGMNET/Workspace/releases/tag/v1.0.4.1). Earlier versions: [all releases](https://github.com/GFGMNET/Workspace/releases).

## Start here

- **[[Getting Started|Getting-Started]]**: install, first project, first feature (10 minutes)

## Features

What a project can have. Every feature page starts with **what you need** for it.

- [[All features|Features]]: how features work, all settings, your own feature types · [[Built-in features|Built-in-features]]: restore and update
- [[Wiki|Feature-Wiki]] · [[Knowledge|Feature-Knowledge]] · [[Gallery|Feature-Gallery]] · [[Files|Feature-Files]] · [[Scripts|Feature-Scripts]] · [[Diagrams|Feature-Diagrams]]
- [[Tasks|Feature-Tasks]] · [[Calendar|Feature-Calendar]] · [[Team|Feature-Team]] · [[Map|Feature-Map]] · [[Contacts|Feature-Contacts]] · [[Devices|Feature-Devices]]
- [[Chat|Feature-Chat]] · [[Skills|Feature-Skills]] · [[Issues|Feature-Issues]] · [[Ticket (GLPI)|Feature-Ticket]] · [[ComfyUI|Feature-ComfyUI]] · [[Version Control|Feature-Version-Control]]
- Layouts for text: [[Journal|Layout-Journal]] · [[Book|Layout-Book]] · [[Sticky notes|Layout-Sticky-notes]] · [[Board|Layout-Board]] · [[Table|Layout-Table]] · [[Blog|Layout-Blog]]

## MCP

How the LLM of the chat uses other programs. Every MCP page starts with **what you need** for it.

- [[About MCP|MCP]] · [[MCP connections|Feature-MCP]] · [[Add your own MCP|MCP-Add-your-own]]
- The MCPs that come with the app: [[Blender|MCP-Blender]] · [[Unity|MCP-Unity]] · [[Unreal Engine|MCP-Unreal]] · [[Godot|MCP-Godot]] · [[OpenSCAD|MCP-OpenSCAD]] · [[FreeCAD|MCP-FreeCAD]] · [[Higgsfield|MCP-Higgsfield]]

## More

- [[Projects]]: how `project.yaml` works, templates
- [[Dashboard]]: your own blocks on each project's Overview
- [[Building Blocks|Building-Blocks]]: pages, tables, Kanban, calendar, org chart, map, diagrams, scripts, chat …
- [[LLM]]: chat with any LLM, skills, workspace MCP server
- [[Editor and Explorer|Editor]] · [[Desktop App|Desktop-App]]: its own window, tray, reminders, start with Windows
- [[Secrets]]: API keys and passwords, kept encrypted
- [[Security]] · [[Signing certificate|Signing-certificate]]: what protects you, how to trust the program
- [[Data and Updates|Data-and-Updates]]: where your data lives, how to update
- [[Backup]] · [[Import and Export|Import-and-Export]]: what to back up; bringing files in and out
- [[Help inside the app|Help]] · [[FAQ]]
- **[[Requirements]]**: everything the workspace should do, with status (done, planned, open) and the GitHub issue for each

## For developers

- [[Design]]: architecture and rebuild guide
- Bugs: [[Known bugs|Known-bugs]] and [[Known hiccups|Known-hiccups]] first, then [Issues](https://github.com/GFGMNET/Workspace/issues)
- Ideas: [[Vote for features|Vote-for-features]] or the form [New idea](https://github.com/GFGMNET/Workspace/issues/new?template=new-idea.yml)
- Security: [[Known security issues|Known-security-issues]]; report new ones privately (Security tab → Report a vulnerability)

> These pages are generated from `docs/` in the repository. Edit them there, not here, or your changes are overwritten on the next update.
