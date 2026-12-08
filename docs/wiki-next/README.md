# Wiki pages that are not published yet

`docs/wiki/` is published to the GitHub wiki on every push, and packed into the app's help (*Help & wiki*) by every release build. Pages for a version that
is **not released yet** wait here, so they don't go online too early (maintainer's decisions 2026-11-20 and 2026-11-23):

- **1.0** (history): its pages were moved into `docs/wiki/` when 1.0 was released on 26 Nov 2026.
- **Later versions:** one folder per version, e.g. `v1.0.2/`. Put new or changed pages for that version
  there (whole pages, same file names as in `docs/wiki/`; a changed `_Sidebar.md` too). The release of that version moves the
  folder's pages into `docs/wiki/` and deletes the folder — then the wiki is published.

Edit wiki text for a coming version here, not in `docs/wiki/`.

1.0.1 is out (26 Nov 2026) and 1.0.2 is out (7 Dec 2026): their pages are in `docs/wiki/`.

Waiting for **1.0.3** in `v1.0.3/`: `Dashboard.md`, `Feature-Tasks.md`, `Feature-Calendar.md`, `Feature-Contacts.md`, `Feature-Devices.md`, `Feature-Map.md` and `Feature-Team.md` (plan *Dashboard: the old Overview parts as blocks*; the last five only say "dashboard block *Coming up*" instead of "overview *coming up*");
`Projects.md`, `Feature-Files.md`, `Feature-Scripts.md`, `MCP.md`, `Feature-MCP.md` and `Feature-ComfyUI.md` (plan *Folders*); `FAQ.md` (plan *A .gitignore in every new project*; `Projects.md` has a line too);
`Editor.md` (new) with `Home.md`, `_Sidebar.md`, `Backup.md`, `Building-Blocks.md`, `Data-and-Updates.md`, `Secrets.md` and again `Projects.md`, `Feature-Scripts.md`, `FAQ.md` (plan *Editor*).
**At the release of 1.0.3 also delete `docs/wiki/VS-Code-and-Explorer.md`** — `Editor.md` replaces it.
**Also at that release (texts that are still right for 1.0.2, so they are not changed before):** in `CODE-SIGNING-POLICY.md` (part *Privacy*) take out the sentence about the *VS Code* tab and the link to Microsoft's privacy statement — the Editor is packed into the app and downloads nothing.
**When the unused VS Code part is taken out of the program** (plan EDITOR, part 8, step 3): `docs/wiki/Security.md` names "the VS Code token" among the app-private files — take those words out then, and clean the VS Code parts of `docs/DESIGN.md`.
