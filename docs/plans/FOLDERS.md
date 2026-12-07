# Plan: Folders: the project says where a feature saves

**Draft** (7 Dec 2026) — all checks done (run of 7 Dec 2026, 15:35): 49 of 50 steps OK; the one failed step is the one the maintainer accepted (decision 9). Not approved yet, nothing is built.

## 1) Name

Folders: the project says where a feature saves

## 2) Planned release version

1.0.3 (the open version; maintainer, 7 Dec 2026: "next will be 1.0.3").

## 3) Feasible? Checked per function, with the result

Checked with the 1.0 app server and a data folder like a real one, on Windows and Linux.
Check: `docs/plans/checks/folders-check.js` — GitHub Actions "Plan checks", plan = folders (run 47843462130,
7 Dec 2026: 50 steps on each system, **49 OK, 1 failed** — the failed one is the step about existing projects below; the first run,
47840273161, had 32 steps without the screens). The app's part was checked with the changes of part 8c,
which are on the branch `check/folders`, not on `main`.

- Where a feature saves is written in `project.yaml` as `folder:` — **OK** (all 16 built-in features that keep files; an entry of each kind — page, record, diagram, picture, file, script — lands in the named folder)
- Where an MCP saves is written in `project.yaml` as `folder:` too — **OK** (also when it is added later; a folder outside the project is refused)
- Features and MCPs that name the same folder share it — **OK**
- Without `folder:` everything saves where it does today — **OK** (features, MCPs, ComfyUI)
- Files shows the project's root folder — **OK** for new projects
- Scripts has no folder of its own — **OK** for new projects

**The failed step (existing projects):** the new Files and Scripts come as a new version of these built-in features. The
app then keeps existing projects on the old version until the user clicks "Use the new version" — but only when the
feature stands in `project.yaml` the way the app writes it (`files:` on a line of its own). A project where someone
wrote `files: {}` by hand is **not** kept on the old version: after the update its Files tab shows the root folder at
once. Nothing is moved or lost (checked), the files are still in `files/`. This gap is in the update of built-in
features since 1.0.1 (`retarget` in `rust/crates/pw-core/src/builtin.rs`), not new in this plan. The maintainer, 7 Dec 2026:
the check is passed; the release notes tell users to migrate (decision 9). The gap is not closed in this plan.

- In the Scripts tab and the Files tab a file is listed and opens — with the root folder and with a folder of their own,
  also a file in a sub folder — **OK** in Chromium and WebKit on both systems (18 steps). Before the repair of decision 10
  a click on a script did not open it when the folder was the root folder (found on 7 Dec 2026 by trying the screens).

Checked: 7 · Failed: 0 of the seven functions, 1 step about existing projects (accepted, decision 9) · Unchecked: 0

## 4) Description

The maintainer, 7 Dec 2026:

- Too many folders in a project, too many empty ones, and some make no sense.
- Some features work together. Gallery creates the folder Gallery, ComfyUI stores its images there too. The MCP
  Higgsfield creates its own folder — but this is picture and video content as well, so for him it belongs to the gallery.
- It makes no sense to bake in the folder that every feature or MCP creates. The solution would more likely be that
  `project.yaml` contains the directory:

```yaml
gallery:
  folder: Gallery
comfyui:
  folder: gallery
```

Gallery, ComfyUI and Higgsfield are only his example, not rules for these three (maintainer, 7 Dec 2026).

Also the maintainer, 7 Dec 2026: Files and Scripts make no sense together. Files should be the root folder of the
project, and Scripts should have none extra. (Claude had left this out of the plan; added on his word: "yes both of them".)

How Claude understood it (told to the maintainer the same day, his answer: "yes update the plan"):

1. Where a feature or an MCP saves is written in `project.yaml` as `folder:`, the same way for all of them. Nothing is fixed in the program.
2. Features and MCPs that name the same folder share it.
3. There are no special rules for single features.

How it is today (read from the code, and tried with the old test server):

| What | Today |
|---|---|
| A normal feature (Wiki, Tasks, Gallery, Files, Scripts …) | Its folder has the name of its key in `project.yaml`. A line `folder:` under the feature in `project.yaml` **already changes it**, and two features with the same `folder:` already share that folder (tried: a wiki page landed in the folder that the gallery also uses). It is not described in the wiki. |
| ComfyUI | Its pictures go into the Gallery's album `KI_Pictures` when the project has a Gallery, otherwise into `comfyui/results/`. Its workflows are in `comfyui/workflows/`. |
| An MCP (Higgsfield, Blender …) | Its results go into a folder with the MCP's name. That name is fixed in the program; nothing in `project.yaml` can change it. |
| Files | Shows its own folder `files/` inside the project. |
| Scripts | Shows its own folder `scripts/` inside the project. |
| Explorer (built-in tab) | Shows the project's root folder with everything in it. |
| Empty folders | Every feature's folder is created as soon as the project has the feature, also when nothing is in it. |

So the new parts are: the MCP's folder, ComfyUI following `folder:` in a clear way, Files and Scripts without folders of
their own, and the description for users.

## 5) Open points, only about this feature

None (7 Dec 2026). The maintainer confirmed the goal and the way an MCP's folder is written (his example). The question
about Scripts was not needed: without a folder of its own it stores in the root folder, and nothing else is touched.

## 6) Decisions, only about this feature

| id | decision |
|---|---|
| 1 | Where a feature or an MCP saves is written in `project.yaml` as `folder:`, the same way for all of them. Nothing is fixed in the program. |
| 2 | Features and MCPs that name the same folder share it. |
| 3 | No special rules for single features. |
| 4 | Without `folder:` everything saves where it does today (maintainer, 7 Dec 2026: "yes" to this point) — except Files and Scripts, decisions 6 and 7. |
| 5 | Version 1.0.3. |
| 6 | Files shows the project's root folder, not a folder `files/` of its own. |
| 7 | Scripts gets no folder of its own: its scripts are stored in the project's root folder. |
| 8 | This plan changes only where things are stored. Nothing else about any feature is touched. |
| 10 | The repair of the Scripts screen is part of this plan: with the root folder, a script must open in the Scripts tab as it does today (maintainer, 7 Dec 2026). |
| 9 | The check counts as passed. Existing projects are not migrated by the app: the release notes say that the user has to move the `files` folder to the root folder, and the `scripts` folder inside the files folder (maintainer, 7 Dec 2026). For Scripts it does not matter whether he moves the folder or its content: the folder or its content must be inside the root folder, that is all. |

## 7) Risks

| id | risk | suggestion |
|---|---|---|
| 1 | Windows treats `Gallery` and `gallery` as the same folder, Linux as two. | The wiki says: write the name the same way everywhere. |
| 2 | Two features in one folder see each other's files, and deleting a file in one deletes it for the other — it is the same file. | Say it in the wiki. |
| 3 | When `folder:` is added or changed later, the files already saved stay in the old folder. | The app moves nothing; the wiki says to move them. |
| 4 | Existing projects have their files in `files/` and their scripts in `scripts/`. After the change the Files tab shows the root, where `files/` and `scripts/` are two folders among the others. Nothing is lost, but it looks different. | Say it in the release notes. |
| 5 | With Files on the root folder, the Files tab and the built-in Explorer tab show the same folder. | Only to know; no change to the Explorer in this plan. |
| 6 | Found by the check: an existing project with `files: {}` or `scripts: {}` written by hand jumps to the new version at the update (see part 3). | Accepted by the maintainer (decision 9): not closed here; the release notes tell users to migrate. |

## 8) Detail workflow

### 8a) Flow diagram

```mermaid
flowchart TD
  A[A feature or an MCP saves something] --> B{Does project.yaml name a folder for it?}
  B -- yes --> C[It saves in that folder of the project]
  B -- no --> D[It saves where it does today]
  C --> E[Another feature or MCP with the same folder: sees the same files]
```

### 8b) The YAML file

```yaml
gallery:
  folder: Gallery
comfyui:
  folder: Gallery          # same folder as the gallery
wiki:
  folder: docs
mcp:
  - name: higgsfield
    folder: Gallery        # an MCP names its folder the same way
  - blender                # no folder: as today, a folder called blender
```

### 8c) How it is done

| id | desc |
|---|---|
| 1 | Normal features: `folder:` under the feature in `project.yaml` already decides the folder (see part 4). Nothing changes; the check proves it for every kind of feature, and a test keeps it that way. |
| 2 | MCPs (`rust/crates/pw-server/src/chat.rs`, `rust/crates/pw-core/src/mcps.rs`): the folder for an MCP's results is the `folder:` of its entry under `mcp:`; without it, the MCP's name as today. The note the chat gives Claude names that folder. |
| 3 | ComfyUI (`rust/crates/pw-server/src/comfyui.rs`): with `folder:` its pictures are saved in that folder. Without `folder:` nothing changes (today: the Gallery's album `KI_Pictures` if the project has a Gallery, else `comfyui/results/`) — decision 4. |
| 4 | Files (decision 6) and Scripts (decision 7): the built-in feature files `app/starter/features/files.yaml` and `scripts.yaml` get `folder: .` (the project's root folder) and `version: 2`. Nothing in the program changes for this, and nothing else about the two tabs (decision 8). Existing projects keep the old version until the user switches ("Use the new version"). |
| 4a | Scripts screen (`app/public/explorer.js`, the part for the layout `code`): repaired so that a file opens when the feature's folder is the root folder (decision 10). Nothing in the look changes. |
| 4b | The check gets a screen part: in the Scripts tab and in the Files tab, with the root folder and with a folder of their own, a file is listed and opens. |
| 5 | Contract tests for 1 to 3 (only the 1.0 app server). |
| 6 | Docs for 1.0.3: wiki pages *Projects* (the line `folder:`), *Features*, *MCP*, *ComfyUI* in `docs/wiki-next/v1.0.3/`, DESIGN.md, REQUIREMENTS.md, release notes, `docs/readme-next/README.md`. |

Not in this plan: creating a folder only with its first entry (the maintainer did not confirm it).
