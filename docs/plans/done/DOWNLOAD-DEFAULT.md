# Plan: Download default MCPs and skills

**Released in 1.0.2** (7 Dec 2026) · was **Ready 2 Deploy** (approved by the maintainer on 1 Dec 2026, after he saw the two screens: "screens approved") — issue #130.

## 1) Name

Download default MCPs and skills

## 2) Planned release version

1.0.2 (maintainer, 1 Dec 2026).

## 3) Feasible? Checked per function, with the result

Not checked — the maintainer, 1 Dec 2026: no checks are needed for this, it is just a button that downloads MCPs or skills.

- A button "Download default" in the MCP tab gets the default MCPs from the Git repository — **not checked**
- A button "Download default" in the Skills tab gets the default skills from the Git repository — **not checked**

Checked: 0 · Unchecked: 2 (no checks, the maintainer's decision) · Failed: 0

## 4) Description

The maintainer, 1 Dec 2026:

- A new default MCP only reaches people with an update of the app. That is fine as the app starts, but we should plan
  something to get the default ones from the Git.
- For features there is already a function in the app that does this, so no need for that.
- So just a button under MCP or Skill which says "Download default".
- Include it in 1.0.2. There should be no open points and no checks for this: it is just a button which downloads MCPs or skills.

The two screens:

![The MCP tab with the button "Download default"](../img/download-default-mcp.png)

![The Skills tab with the button "Download default"](../img/download-default-skills.png)

(The pictures are made with the screens of the app as they are today. In the lower left they show the old version number
of the stand-in server the pictures were made with; that is not part of the plan.)

## 5) Open points, only about this feature

None (the maintainer, 1 Dec 2026: there should be no open points for this).

## 6) Decisions, only about this feature

| id | decision |
|---|---|
| 1 | A button "Download default" in the MCP tab and one in the Skills tab (maintainer, 1 Dec 2026). |
| 2 | It gets the default MCPs or the default skills from the Git repository (maintainer, 1 Dec 2026). |
| 3 | Nothing for features: the app already has "Restore built-in features" (maintainer, 1 Dec 2026). |
| 4 | Version 1.0.2 (maintainer, 1 Dec 2026). |
| 5 | No open points and no checks for this plan (maintainer, 1 Dec 2026). |

## 7) Risks

| id | risk | suggestion |
|---|---|---|
| 1 | An MCP file tells the app which program to start. Files that come from the internet must be the real ones. | The app only asks its own repository (`GFGMNET/Workspace`, the same one the update uses), over a protected connection, and only takes the two folders with the defaults. Nothing else is downloaded. |
| 2 | Unlike the update of the app, single files are not signed. The protection is GitHub and the protected connection. | Only the maintainer and Claude can change the repository. The wiki says where the files come from. |
| 3 | A default MCP can arrive this way before the version that brings its wiki article is released. | When a default MCP is added, its wiki article goes online at the same time. |
| 4 | Without internet, or when GitHub doesn't answer, nothing can be downloaded. | The button says so in a short message; nothing is changed. |
| 5 | There are no default skills yet, so the button in the Skills tab finds nothing for now. | It says "There are no default skills yet". |
| 6 | Not checked (decision 5). | The app's normal tests get one for the button, with a stand-in for GitHub. |

## 8) Detail workflow

### 8a) Flow diagram

```mermaid
flowchart TD
  A[MCP tab or Skills tab: Download default] --> B[The app asks the Git repository for the default files]
  B --> C[New ones are put into data/mcp/ or data/skills/]
  C --> D[A short message: how many are new]
  D --> E[A project uses one by naming it, as before]
```

### 8b) The YAML file

None. Nothing is written in `project.yaml` for this.

### 8c) How it is done

None of these details were asked for by the maintainer; they are how Claude would build it.

| id | desc |
|---|---|
| 1 | The two buttons as in the pictures: in the MCP tab next to the filter, in the Skills tab above the search. Nothing else on these screens changes (`app/public/views.js`). |
| 2 | Where the defaults are in the repository: the MCPs in `app/starter/mcp/` (the same files that come with the app), the skills in `app/starter/skills/<name>/SKILL.md` (empty for now). The newest state of the repository is taken (branch `main`). |
| 3 | What the button does with them — the same rule as at the start of the app: a default that is missing in `data/mcp/` or `data/skills/` is added; one that is there is only replaced when the one from the repository has a higher `version:`. Nothing else in the folder is touched. |
| 4 | Nothing is switched on in a project by the button: a project uses a default by naming it, as before. |
| 5 | A short message says what happened: how many are new or updated, "Everything is up to date", "There are no default skills yet", or that GitHub can't be reached. |
| 6 | The app asks GitHub the same way the update check does (`rust/crates/pw-server/src/`), with the repository from the app's settings. Only files that end in `.yaml` (MCPs) and folders with a `SKILL.md` (skills) are taken. |
| 7 | The app's normal tests get one for the button, with a stand-in for GitHub (risk 6). |
| 8 | Docs: the wiki pages MCP, "Add your own MCP" and Skills, DESIGN.md, REQUIREMENTS.md, readme-next, release notes `docs/releases/v1.0.2.md`. |
