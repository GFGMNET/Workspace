# Plan: Folders: the project says where a feature saves

**Draft** (7 Dec 2026) — not approved, not checked, nothing is built.

## 1) Name

Folders: the project says where a feature saves

## 2) Planned release version

1.0.3 (the open version) — to be confirmed by the maintainer (open point 6).

## 3) Feasible? Checked per function, with the result

Not checked yet. The check is written after the maintainer has answered the open points in part 5 and the plan is updated.

- In `project.yaml` a feature can name its folder with `folder:` — **not checked**
- Two features can name the same folder and share it (Gallery and ComfyUI) — **not checked**
- An MCP can name its folder too (Higgsfield into the gallery folder) — **not checked**
- Without `folder:` a feature saves where it does today — **not checked**

Checked: 0 · Failed: 0 · Unchecked: 4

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

How Claude understood it (told to the maintainer the same day, his answer: "yes"):

1. In `project.yaml`, every feature can get a line `folder:` that names where it saves.
2. Two features may name the same folder and then share it, for example Gallery and ComfyUI.
3. The same goes for an MCP, for example Higgsfield saving into the gallery folder.
4. Without `folder:`, a feature saves where it does today.

How it is today (read from the code, and tried with the old test server):

| What | Today |
|---|---|
| A normal feature (Wiki, Tasks, Gallery, Files, Scripts …) | Its folder has the name of its key in `project.yaml`. A line `folder:` under the feature in `project.yaml` **already changes it**, and two features with the same `folder:` already share that folder (tried: a wiki page landed in the folder that the gallery also uses). It is not described in the wiki. |
| ComfyUI | Its pictures go into the Gallery's album `KI_Pictures` when the project has a Gallery, otherwise into `comfyui/results/`. Its workflows are in `comfyui/workflows/`. |
| An MCP (Higgsfield, Blender …) | Its results go into a folder with the MCP's name. That name is fixed in the program; nothing in `project.yaml` can change it. |
| Empty folders | Every feature's folder is created as soon as the project has the feature, also when nothing is in it. |

So the new parts are: the MCP's folder, ComfyUI following `folder:` in a clear way, and the description for users.

## 5) Open points, only about this feature

Each one has Claude's suggestion. None of them is decided.

| id | question | suggestion |
|---|---|---|
| 1 | How is the folder of an MCP written in `project.yaml`? | Under the MCP's name: `mcp:` → `- name: higgsfield` with `folder: gallery` below it. |
| 2 | The Gallery shows each sub folder as an album. Where inside the shared folder do ComfyUI and an MCP save? | `folder:` may name a sub folder, e.g. `folder: gallery/Higgsfield` — then it is an album of its own. Without a sub folder the files lie directly in the gallery folder. |
| 3 | ComfyUI has pictures and workflows. Which of them does `folder:` move? | The pictures. The workflows stay in `comfyui/workflows/`, so they don't show up as an album. |
| 4 | When `folder:` is added or changed later, what happens to files already in the old folder? | The app moves nothing. The wiki says: move the files yourself. |
| 5 | The earlier wishes: no empty folders, Files shows the project's root folder, Scripts without a folder of its own. Part of this plan? | "No empty folders" yes (a folder is created with its first entry). Files and Scripts need no change: with this plan `folder:` can point them where he wants. |
| 6 | Version. | 1.0.3. |

## 6) Decisions, only about this feature

| id | decision |
|---|---|
| 1 | In `project.yaml` every feature can name where it saves with `folder:`. |
| 2 | Two features may name the same folder and share it (Gallery and ComfyUI). |
| 3 | The same goes for an MCP (Higgsfield into the gallery folder). |
| 4 | Without `folder:` a feature saves where it does today. |

## 7) Risks

| id | risk | suggestion |
|---|---|---|
| 1 | Windows treats `Gallery` and `gallery` as the same folder, Linux as two. | The wiki says: write the name the same way everywhere. |
| 2 | Two features in one folder see each other's files (a text file among pictures, a workflows folder as an album). | The wiki says which features fit together; the Gallery only shows pictures, videos and audio anyway. |
| 3 | Deleting in one feature deletes the file for the other one too — it is the same file. | Say it in the wiki. |

## 8) Detail workflow

Written out when the open points in part 5 are answered.
