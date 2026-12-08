# Editor and Explorer

## What you need

Nothing. The editor is part of the app and works without internet. (Until 1.0.2 this place was the **VS Code** tab, which
needed VS Code installed. It is gone — see *Coming from the VS Code tab* below.)

## Editor: the switch Project / Files

Every project page has a switch at the top right: **Project** and **Files**.

- **Project** is the project as you know it: the tabs with its features.
- **Files** shows the project's own folder — every file — with the list on the left and the **editor** on the right.

The editor is Monaco, the editor part of VS Code: colours for the code, line numbers, a small map of the file at the right
edge, search and replace, several cursors.

### Using it

1. Open a project and click **Files** (top right).
2. Click a folder to open it, click a file to open it in the editor. **Filter files** above the list finds a file by its name.
3. Type. The file is marked *changed* until you save: the **Save** button or **Ctrl+S**.
4. **+ File** makes a new file. A folder in front of the name (`scripts/backup.ps1`) is created with it.
5. Click **Project** to go back to the tab you came from. What you had open in **Files** stays open, also text you have
   not saved yet — until you open another project or close the app.

Useful keys in the editor: **Ctrl+F** find · **Ctrl+H** replace · **Alt+click** more cursors · **F1** all commands of the editor.

### Maximize

The button with the four corners (next to **Save**) lets the editor fill the whole window. The same button brings it back.

### Two files side by side

1. Click the button with the two halves (next to the maximize button). A second, empty side opens.
2. The side you clicked last has a coloured border. Click a file in the list: it opens on that side. Or drag a file from
   the list onto a side.
3. Each side has its own **Save**. The **✕** on the right side closes it again.

The same file can't be open on both sides.

### Good to know

- Only text files open in the editor. Pictures and other files: use the **Explorer** tab.
- Rename, move, delete, upload and download files in the **Explorer** tab.
- The editor follows the app's light and dark.
- The editor has **no terminal, no extensions and no Git panel**. To run a script or use Git, open a terminal of your
  computer in the project's folder (**Manage** → *Copy path*).

## Explorer

Every project has an **Explorer** tab with all its files as a tree, including `project.yaml`, `.claude/` and `.mcp.json`. **Explorer** in the sidebar shows the whole workspace: all features and projects.

- **Viewing:** text files open in a small code editor with syntax colours and line numbers (Tab indents, Ctrl+S saves). Markdown has a preview, and images are shown.
- **Managing files:** new file or folder, upload, rename or move, download, and delete. Deleted files go to `.trash`, so nothing is really lost.
- **YAML is checked:** a broken `project.yaml` or feature file is not saved, and the error names the line.

## Scripts

The **Scripts** feature is an explorer for the project's own folder (until 1.0.2: its `scripts/` folder). **+ Script** starts from a template: PowerShell, batch, Bash, Python, JavaScript, SQL, Markdown or text.

## Coming from the VS Code tab

Since 1.0.3 the **VS Code** tab and the buttons **Open in VS Code** are gone. The **Files** side of the switch replaces them.

- Your projects need no change: the VS Code tab stored nothing in a project.
- `hide_tabs: [vscode]` in an old `project.yaml` does nothing any more; you can delete the word.
- VS Code stays installed on your computer. You can still open a project's folder with it yourself.
- What the VS Code tab had and the Editor does not: the terminal, extensions, the Git panel.
