# FAQ

> **Use at your own risk.** Workspace is free software, provided "as is" without any warranty (MIT License).
>
> **You are responsible for your data and its backups** — not the app and not its maintainer. Back up your `data` folder regularly and before every update: [[Backup]].

## Basics

### What do I need to run Workspace?
Supported:
- **Windows 11**, 64-bit (x64). Nothing else to install — the window engine (WebView2) is part of Windows 11.
- **Linux**, 64-bit (x64), with glibc **2.39 or newer**. For the window: WebKitGTK 4.1 (most desktops have it). For example:

  | Linux | Works from |
  |---|---|
  | Ubuntu and its flavours (Kubuntu, Xubuntu, Lubuntu, Ubuntu MATE …) | 24.04 |
  | Linux Mint | 22 (LMDE: 7) |
  | Pop!_OS | 24.04 |
  | elementary OS | 8 |
  | Zorin OS | 18 |
  | Debian | 13 |
  | Fedora | 40 |
  | Red Hat Enterprise Linux, Rocky Linux, AlmaLinux | 10 |
  | Arch Linux, Manjaro, EndeavourOS, openSUSE Tumbleweed, Kali (always kept up to date) | current version |

  Not in the list? Open a terminal and type `ldd --version`. If the first line shows **2.39** or a higher number, Workspace works.

Not supported:
- Windows 10 and older
- macOS
- ARM computers (e.g. Raspberry Pi, Windows on ARM)
- Older Linux, e.g. Ubuntu 22.04, Linux Mint 21, Debian 12 — Workspace does not start there, also not `workspace-server`

Optional, for the chat: an LLM — Claude CLI, or any other LLM by its address (see the Chat questions below).

### Do I need a database or a server?
No. The program runs a small local app on your PC (`localhost`), and everything is files in `data/`.

### Can several people use it? Can we share a folder?
Yes, since 1.0.4: several people can work in the same project at the same time, also in the same file. Each person runs
Workspace on their own PC, and one folder is shared any way you like (network drive, OneDrive, DAV). You set it up with one
small file next to the program — see [[Working together|Working-together]].

Without that file nothing changes, and the old advice still holds: if you only put the `data` folder on OneDrive or a
network drive, work one after the other or in different projects — two people in the same project at the same time
overwrite each other.

### Does it need internet?
No, except for a chat with an LLM on the internet (Claude, or a service like OpenRouter), MCP servers that are online, the Issues tab with github.com, and the weekly update check (which simply fails quietly when offline). The help (**Help & wiki** in the side bar) works offline. LM Studio, ComfyUI, Forgejo, GLPI and Version Control only need your own network, if they run on another PC.

### How do I get new versions?
The app tells you: once a week it checks GitHub and shows *Version X is available* with an **Update now** button. See [[Data and Updates|Data-and-Updates]].

### Does it run on Windows 10?
No. Workspace 1.0 needs **Windows 11** (64-bit). Linux is supported too (see below).

### Does it run on Linux?
Yes (x64). Download `workspace-v…-linux-x64.zip`, unzip it, and run `./workspace`. On a server without a desktop, run `./workspace-server` instead (no window). ARM computers (e.g. a Raspberry Pi) are not supported.

### Can I open it from another computer?
The app only listens on the computer it runs on (`127.0.0.1`), for safety. To reach it from another computer, use an SSH tunnel (`ssh -L 4321:localhost:4321 server`) rather than opening it to the network.

### Why does it open in its own window and not in my browser?
The download is a desktop app that uses your system's browser engine. To use your browser instead, choose **Open in browser** in the tray menu, or start it with `--browser`. While the app runs, any browser on the same computer can open http://localhost:4321 too.

### I still have the old app (0.x)
It is deprecated. See [[Moving to 1.0|Moving-to-1.0]].

## Starting the app

### Windows says "Windows protected your PC" when I start the exe
Workspace is signed with the project's own certificate, which Windows doesn't know yet. Trust it once and the warning is gone: [[Signing certificate|Signing-certificate]]. Or click **More info → Run anyway**.

### The app doesn't start
Go through these in order:
1. Windows says *"Windows protected your PC"*: see [Windows protected your PC](#windows-says-windows-protected-your-pc-when-i-start-the-exe).
2. *"Port 4321 is already in use"*: see [Port 4321 is already in use](#port-4321-is-already-in-use).
3. Linux: the window needs WebKitGTK 4.1. Install it, or start with `./workspace --browser`.
4. No window opens: start it with `--browser` and open http://localhost:4321.
5. Still nothing: report a bug on GitHub and write which system you use (Windows 11 or Linux) and what you see.

### "Port 4321 is already in use"
The workspace is already running. Open http://localhost:4321, or start a second one with a port number: `Workspace.exe 4322` on Windows, `./workspace 4322` on Linux.

### Can I use another port than 4321?
Yes. Start it with a port number: `Workspace.exe 4322` (Windows) or `./workspace 4322` (Linux). Then open http://localhost:4322 in a browser if needed.

## Chat

### What do I need for the chat?
One LLM, any you like:
- **Claude** (default): [Claude CLI](https://docs.claude.com/en/docs/claude-code), installed and signed in once (type `claude` in a terminal), and an internet connection. The chat shows the Claude CLI version, or *Claude CLI not found*.
- **Any other LLM** (`engine: llm`): its address, the model's name and — if it needs one — a token. A model on your own PC (LM Studio, Ollama, …) needs no internet. See *Can I use another LLM instead of Claude?* below.

### The chat says "Claude CLI not found"
Install Claude CLI and run `claude` once in a terminal to sign in. If it's installed somewhere unusual, set `CLAUDE_COMMAND` to its full path.

### Can the LLM change my files?
That is set per project, with `permissions:` under `chat:` in `project.yaml`:
- `ask` (default): the LLM asks first — **Allow** · **Always allow in this chat** · **Don't allow**
- `auto`: the LLM may change files directly
- `read-only`: the LLM only reads

Tip: `auto` for a scratch project, `read-only` for client data. More: [[Chat|Feature-Chat]].

### Where are my chats saved, and can I continue them?
In the project, in the folder `chats/` — one file per conversation. Open an old chat and write on: the LLM continues where it stopped.

### Can I leave the chat while the LLM is answering? How do I stop it?
Yes. Go to another page: the LLM keeps working. Come back to the chat to see the answer so far and any question it is waiting for. **Stop** stops it.

### Can I choose the model?
Yes, with `model:` under `chat:`. With Claude e.g. `model: sonnet` (without it, the Claude CLI default is used); with any other LLM the model's name as the LLM lists it (required).

### Can an LLM manage the whole workspace (create projects and so on)?
Yes. The program is an MCP server; any tool that uses MCP servers can register it. With Claude CLI, once in a terminal:
`claude mcp add project-workspace --scope user -- "C:\Workspace\Workspace.exe" mcp`
(Linux: `-- /path/to/workspace-server mcp`). Then you can ask e.g. *"create a project Office Move with a wiki, tasks and contacts"*. More: [[LLM]].

### Can I use another LLM instead of Claude?
Yes, any LLM — a model on your PC (LM Studio, Ollama, …) or a service on the internet. In the project's `project.yaml`:

```yaml
chat:
  engine: llm                     # claude (default), llm or lmstudio
  url: http://127.0.0.1:11434/v1  # the LLM's address
  model: qwen3:8b                 # the model, as the LLM names it
  token: ${secret:llm_token}      # only if the LLM needs one
  permissions: ask                # the same for every LLM
```

Enter the token under **Settings → Secrets** with the name `llm_token`. The LLM can read, create, change and delete files and run commands in the project, with the same `permissions:` as Claude, and it gets the project's skills and MCP connections. `engine: lmstudio` still works: the same, with LM Studio's address as the default.

### Which LM Studio model should I use?
One with **tool support** (the hammer symbol in LM Studio), e.g. a Qwen Coder model. Small models sometimes don't use the tools and just answer with text. On a weak PC, answers can be slow.

### The chat says LM Studio can't be reached or the model isn't loaded
1. Start LM Studio and turn on its server (Developer → Start server).
2. Load the model named in `model:`.
3. Check `url:` — the default is `http://127.0.0.1:1234`.

### Can I use LM Studio on another computer in my network?
Yes: put that computer's address in `url:` (e.g. `http://192.168.1.20:1234`). LM Studio has **no password** — do this only in your own network.

## Editor

### Where is the VS Code tab?
Gone since 1.0.3. The switch **Project / Files** at the top right of a project replaces it: **Files** shows every file of the
project with an editor that is part of the app — see [[Editor and Explorer|Editor]]. The buttons **Open in VS Code** are gone too.

### Do I need VS Code installed?
No. The editor is packed into the app and works without internet.

### What can the editor not do that the VS Code tab could?
It has no terminal, no extensions and no Git panel. Use a terminal of your computer in the project's folder for that.

### Can I work on two files at the same time?
Yes: the button with the two halves next to **Save** opens a second file beside the first.

### My old project has `hide_tabs: [vscode]`
It does nothing any more. You can delete the word.

## Files & YAML

### Which YAML can I use?
Full YAML 1.2: anchors and aliases (`&name` / `*name`), merge keys (`<<: *name`), block text (`|`, `>`), flow lists `[a, b]`, comments, and several documents separated by `---`. Dates like `2026-11-18` and words like `yes` stay text. A file with an indentation mistake still opens, but shows a warning: fix it so it's standard YAML.

### My `project.yaml` won't save
It has a YAML error; the message names the line. A common cause is indentation: list items need a `-` and the same number of spaces.


### I added `folder:` to a feature and now its tab is empty
Nothing is lost. When you add or change `folder:` in `project.yaml` later, the app makes the new folder and the tab looks
only there. What you saved before is still in the old folder (for a wiki without `folder:` that is `wiki/`). The app moves
nothing by itself: move the files from the old folder into the new one yourself, with the Explorer of your computer or
in the project's **Files**. After that you can delete the empty old folder. More: [[Projects]].

### Can I put a project on Git?
Yes. A project is a normal folder (`data/projects/<name>/`). Open a terminal of your computer in the project folder (**Manage** → *Copy path*), set up Git, commit and push. Only one project folder — never the whole `data` folder.

Your secrets are never in the project folder (only placeholders like `${PW_SECRET_…}`). Your chats and deleted items should stay out. **A project made with 1.0.3 or later already has a `.gitignore` file for that** (the name starts with a dot, so on Linux it is hidden). The app writes it once when the project is created and never changes it afterwards; a project with `location:` gets none. For an older project, save this as `.gitignore` in the project folder:

```gitignore
# Workspace project — what should not go to Git
# your Claude conversations
chats/
# deleted items
.trash/
# local Git copy of the Version Control tab
.version-control/
# personal Claude CLI settings
.claude/settings.local.json
# system junk
Thumbs.db
desktop.ini
.DS_Store
```

(Corrected on 7 Dec 2026: before, the notes stood behind the names, and Git then did not leave these folders out. If you
copied the old version, replace your file with this one.)

If chats were already put on Git before the file was there, the file does not take them out again — remove them from the repository yourself.

### Can I see a Git or SVN repository inside the app?
Yes, read only: the [[Version Control|Feature-Version-Control]] tab shows its files and history. Writing and pushing are not in the app.

## Other programs

### Can the LLM work with Blender, Unity, Unreal, Godot, OpenSCAD or FreeCAD?
Yes. In the project's **MCP** tab add a connection with the program's name (`blender`, `unity`, `unreal`, `godot`, `openscad`, `freecad`). Each program needs a small add-on first — see [[MCP]] and the page of each program.

### Can the LLM make images and videos with Higgsfield?
Yes, with the connection `higgsfield` in the project's MCP tab. You need a Higgsfield account with a paid subscription and sign in once — see [[Higgsfield|MCP-Higgsfield]].

### Can I add another program or service myself?
Yes: place a YAML file for it in the folder `data/mcp/`. The app finds it without an update. See [[Add your own MCP|MCP-Add-your-own]].

### Can I run ComfyUI workflows from the app?
Yes, with the [[ComfyUI|Feature-ComfyUI]] tab. Save the workflow in ComfyUI with **Workflow → Export (API)**; the normal save format can't be run.

### I deleted a built-in feature. How do I get it back?
**Features → Restore built-in features**. See [[Built-in features|Built-in-features]].

## Your data

### Where is my data folder?
Next to the program: the folder `data` next to `Workspace.exe` (Windows) or `workspace` (Linux). Everything that is yours is in there.

### Who is responsible for my data?
You are — not the app and not its maintainer. Everything is in your `data` folder: back it up regularly and before every update. How: [[Backup]].

### I deleted something by mistake
Look in `.trash` inside the project folder. Nothing is really deleted by the app.

### How do I move Workspace to another PC?
1. Back up and copy your `data` folder ([[Backup]]).
2. On the new PC, download Workspace, unzip it and put your `data` folder next to the program.
3. Start it. **Secrets** can't be read on another PC: under **Secrets** click *Remove all secrets* and enter them again.

### How do I uninstall Workspace?
1. Back up your `data` folder if you want to keep it.
2. If you turned on **Start with Windows** in the tray menu, turn it off.
3. Quit Workspace (tray → Quit) and delete its folder. Nothing else is installed on your PC.

## Help & feedback

### Where do I report a bug?
First look at [[Known bugs|Known-bugs]] and [[Known hiccups|Known-hiccups]] — maybe it is already known. If not, open an [issue on GitHub](https://github.com/GFGMNET/Workspace/issues/new): what you did, what happened, Windows 11 or Linux.

### Is it a bug or a hiccup?
The maintainer decides. Bugs are fixed in a version ([[Known bugs|Known-bugs]]); hiccups are small problems that are not bugs, e.g. something that goes away after a restart ([[Known hiccups|Known-hiccups]]).

### Where do I suggest a feature?
Look at [[Vote for features|Vote-for-features]] and vote 👍 / 👎. Something new? Use the form [New idea](https://github.com/GFGMNET/Workspace/issues/new?template=new-idea.yml).

### I found a security problem
Please report it **privately**: on GitHub open the **Security** tab of the project → **Report a vulnerability** — not as a normal issue. Known ones: [[Known security issues|Known-security-issues]].
