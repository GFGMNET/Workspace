# Working together

Several people work in the same project at the same time — also in the same file. Everyone keeps their own Workspace on
their own PC; only a folder is shared, any way you like: a network drive, OneDrive, a DAV folder. Since 1.0.4.

## What you need

- **Workspace 1.0.4 or newer on every PC.** An older Workspace does not know working together and must not use the shared folder.
- **One folder that everyone can reach** with their own PC, for example `Z:\Team\Workspace` on a network drive or a
  folder in OneDrive that is shared with the others. Best a new, empty folder.
- Nothing else: no server, no accounts, no sign-in.

## Set it up

1. Close Workspace.
2. Next to the program (next to `Workspace.exe` on Windows, `workspace` on Linux) make a text file called
   **`workspace.yaml`** with one line — the shared folder, as *this* PC sees it:

   ```yaml
   data: "Z:\Team\Workspace"
   ```

3. Start Workspace. That's it.
4. Every other person does the same on their PC. The folder can have another name there (for example
   `C:\Users\anna\OneDrive\Team\Workspace`) — it only has to be the same shared folder.

To set up one more PC quickly, copy the whole program folder to it: `workspace.yaml` travels with it. Nothing else has to
be set on that PC, as long as the shared folder has the same name there.

**Your data so far.** If the shared folder is empty, you start with an empty Workspace. To start with the projects you
already have, copy what is *inside* your `data` folder (`projects`, `features`, `templates`, `settings.yaml` …) into the
shared folder **before** the first start with `workspace.yaml`. The first Workspace that starts takes it over. A `data`
folder that you already shared before 1.0.4 is taken over the same way: name it in `workspace.yaml`.

## What you will notice

- **The others' changes appear by themselves** — a new page, a moved task, a picture — a moment after their sharing tool
  has brought them. No message, no question, nothing to click.
- **In the editor (Project / Files) you see the others type.** When Mike adds a line to a script that Anna has open, the
  line appears in Anna's file. A small label in the bar above the file shows who is changing it right now. Both can type
  in the same file at the same time.
- **What you type in the editor is saved by itself** every two seconds, so the others can see it. You don't have to press
  Save (it still works).
- **Nothing is overwritten.** When two people change the same file in different places, both changes are in the file.
- **How fast** the others see your change depends on how fast your sharing is: a network drive is quick, OneDrive can
  take a while. Workspace can't make it faster.

## When two people change the very same place

Nothing is lost — but have a look at the result:

| What | What happens |
|---|---|
| The same word or line of a text | Both people's text is kept, one after the other (`jump = 4` changed to 6 and to 9 becomes `jump = 96`). |
| The same single value (the status of a task) | The later one counts. |
| The same picture or other file that is not text, replaced by both | Both are kept: the second one as `name (person).png`. |
| One deletes a file while the other changes it | The file stays, with the change. |

## Good to know

- **Where your pages are.** The shared folder holds only small change files (in `changes/`) — you can't read your pages
  there, and you should never change, move or delete anything in it by hand. The readable pages are on each PC, in the
  folder the app shows as its data folder (Windows: `%LOCALAPPDATA%\Workspace\shared\…\data`, Linux:
  `~/.local/share/workspace/shared/…/data`). Claude and other programs work there as before.
- **Backup.** Back up that data folder on your PC, as before — see [[Backup]]. Back up the shared folder too.
- **Secrets stay on each PC.** Every person enters their own secrets (tokens, passwords) once in **Settings → Secrets**.
  Window size, tray and autostart are also each person's own.
- **Deleted by someone else?** A page or file that someone else deleted is not thrown away on your PC: it lies in
  `.trash/together/` in your data folder.
- **Offline.** If the shared folder can't be reached for a while, you go on working. Your changes go over when it is back.
- **A program outside Workspace** (another editor) that keeps a file open for a long time and then saves it can take
  away what someone else changed in the meantime. In Workspace's own editors that can't happen.
- **A task or another record changed by two people in the same seconds** from a form: for the values the form shows,
  the form's ones count.
- **The shared folder grows**: every change stays in it as a small file. Old change files are not tidied up yet.

## Someone has an older Workspace

A Workspace that is older than the one the others use shows a bar: *This shared folder is used by a newer Workspace.
Please update Workspace.* Until it is updated, its changes stay on that PC and it gets none from the others. Nothing is lost.

## Switch it off

Close Workspace and delete `workspace.yaml`. Workspace then uses the `data` folder next to the program again, as before.
Your pages from working together stay where they were (the data folder named above); copy them over if you want to go on
with them alone.

## If something doesn't work

- **I don't see the others' changes.** Is the shared folder really the same one, and has your sharing tool finished? Look
  into the shared folder: there must be a folder `changes` with one folder per PC in it.
- **A bar says a newer Workspace uses the folder.** Update Workspace (see above).
- **Everything is empty after the first start.** The shared folder was empty. See *Your data so far* above.
