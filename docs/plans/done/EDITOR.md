# Plan: Editor (Monaco replaces VS Code)

**Ready 2 Deploy** (the maintainer, 7 Dec 2026: "if no checks break for the editor it will be ready2deploy" — the check passed on 7 Dec 2026, see part 3) · built on 7 Dec 2026 · **Released in 1.0.3** (8 Dec 2026). One step is still open: the VS Code part inside the program (not visible to the user) is not taken out yet — part 8, step 3.

## 1) Name

Editor

## 2) Planned release version

1.0.3 (the open version; maintainer, 7 Dec 2026: "next will be 1.0.3").

## 3) Feasible? Checked per function, with the result

| # | Function | Result |
|---|---|---|
| 1 | The Monaco editor is packed into the app and loads in the app's window on Windows and Linux, without internet | **OK** |
| 2 | A switch **Project / Files** in the project: Files shows the project's file list and the editor | **OK** |
| 3 | A file of the project opens in the editor, is changed and saved (button and Ctrl+S) | **OK** |
| 4 | A button maximizes the editor and brings it back | **OK** |
| 5 | Two files side by side, each saved on its own | **OK** |
| 6 | The VS Code feature is deprecated; the Editor replaces it (nothing of the VS Code part is needed; an old project that hid the VS Code tab opens as before) | **OK** |

Checked: 6 · OK: 6 · Failed: 0 · Unchecked: 0

- Check: `docs/plans/checks/editor-check.js` with the test page `editor-prototype.html`, GitHub Actions "Plan checks", plan = editor, run 47858146580 (7 Dec 2026).
- 45 steps on Windows and on Linux, none failed. In Chromium and in WebKit, the engines behind the app's window.
- Monaco 0.52.2, packed next to the app's screens and opened from the 1.0 app server: 13.3 MB in 103 files (risk 2). It loaded in 0.6 to 2.6 seconds.
- "Without internet": every request that left the computer was blocked and counted — there was none.
- The runs before this one failed because of mistakes in the check itself, not in Monaco: it asked the page too early; it expected an editor with no file to draw something (Monaco draws nothing without a text); and the second engine found the first one's saved words. Each was corrected in the check and the run repeated.
- Monaco sends a "Canceled" notice of its own when a text is closed while it still works on it. It is harmless; the app must not show it as an error (step 2 of part 8).
- In the WebKit test engine the search opened with Cmd+F, in Chromium with Ctrl+F. The test engine calls itself a Mac. The real app on Linux was not tried.
- Not checked: the real app window (the check uses a test page with the app's styles, like the Dashboard check).

## 4) Description

The maintainer, 7 Dec 2026:

- The VS Code integration works sometimes not — a black window. It was tried several times to fix it. Maybe it is not
  possible to integrate it fully the way he wants. Is there a different app which can fulfil this role?
- Monaco (shown in a demo: it loaded on his side).
- If we use Monaco it replaces VS Code in total: the feature called VS Code will be deprecated and a new feature
  **Editor** replaces it.
- Layout: approved on 7 Dec 2026 after rating pictures — the layout with one switch for the project, **Project / Files**
  (6 points), improved with a button to maximize the editor and a docking so he can work on two scripts at the same time.

The approved pictures:

- Normal: [editor-normal.png](../img/editor-normal.png)
- Two scripts side by side: [editor-two.png](../img/editor-two.png)
- Maximized: [editor-max.png](../img/editor-max.png)

(The pictures are drawn in the real app page. The editor area in them is a stand-in, not the real Monaco.)

How it is today (read from the code, for comparison):

| What | Today |
|---|---|
| VS Code tab | Starts the VS Code that is installed on the computer as a second program and shows it inside the tab. Needs VS Code installed; the first start downloads a part from the internet. This is the tab that sometimes stays black. |
| Explorer tab, Scripts tab | A file list and a small editor of the app's own (colours for the code, line numbers, Save). Buttons "Open in VS Code" open the desktop VS Code. |
| Monaco | The editor part of VS Code, as a library. It is not in the app today. |

## 5) Open points, only about this feature

None. The maintainer answered the one point on 7 Dec 2026 ("I am fine with your suggestion"); it is decision 7.

## 6) Decisions, only about this feature

| id | decision |
|---|---|
| 1 | Monaco replaces VS Code in the app in total. |
| 2 | The feature VS Code is deprecated; a new feature **Editor** replaces it. |
| 3 | Layout: one switch for the project, **Project / Files**. Files shows the project's file list on the left and the editor on the right (picture editor-normal.png). |
| 4 | A button maximizes the editor (picture editor-max.png). |
| 5 | Docking: two files side by side, to work on two scripts at the same time (picture editor-two.png). |
| 6 | Version 1.0.3. |
| 7 | The VS Code tab goes away in the same version that brings the Editor; the buttons "Open in VS Code" go with it. Old projects need no change: the tab stores nothing in a project (maintainer, 7 Dec 2026). |

## 7) Risks

| id | risk | suggestion |
|---|---|---|
| 1 | Monaco is an editor only. What the VS Code tab had and the Editor will not have: a terminal, extensions, the Git panel. | Say it in the release notes. A terminal or more would be a plan of its own. |
| 2 | Monaco makes the app bigger (several MB, measured in the check). | The check measures it; the number goes into this plan. |
| 3 | Monaco must run in the app's window on Windows (WebView2) and Linux (WebKitGTK), packed in, without internet. The demo only showed it in a browser, loaded from the internet. | Function 1 of the check, in Chromium and WebKit. |
| 4 | Projects that have the VS Code tab hidden or use "Open in VS Code" lose these with the update. | Release notes, "Before you update". |
| 5 | The Explorer tab shows the same file list as Files. | No change to the Explorer in this plan. |

## 8) Detail workflow

What follows from the decisions:

```mermaid
flowchart TD
  A[Project page] --> B{Switch: Project or Files}
  B -- Project --> C[The tabs as today]
  B -- Files --> D[File list on the left, editor on the right]
  D --> E[Click a file: it opens in the editor]
  E --> F[Save]
  D --> G[Button: second file next to it]
  D --> H[Button: maximize, and back]
```

How it is done (so far):

| id | desc |
|---|---|
| 1 | Monaco is packed into the app like Mermaid and highlight.js (`app/public/vendor/monaco/vs`, version 0.52.2, listed in `tools/vendor.json`, checked by the weekly library check; brought in by the workflow "Update bundled libraries", input `monaco`). It is loaded when Files is opened for the first time. |
| 2 | The switch Project / Files and the Files view (`app/public/editor.js`, new rules at the end of `app.css`) are built from the existing parts of the app (decisions 3 to 5; the pictures). What is open stays open while the user moves around in the app, also unsaved text. Monaco's own "Canceled" notices are not shown as errors. Screen test: `tests/ui/editor.test.js` (Chromium + WebKit). |
| 3 | The VS Code tab and the buttons "Open in VS Code" are taken out of the screens (decisions 1, 2, 7); an old link to the tab opens the Editor; `hide_tabs: [vscode]` in an old project is ignored. **Still open:** their part inside the program (`rust/crates/pw-server/src/ide.rs`, the routes `/api/ide…` and `/api/fs/vscode`, `ide:` in `data/settings.yaml`, the tests and workflows for it) is not used by the screens any more but is still in the program. Taking it out changes nothing the user sees; it was left for a step of its own, so that the beta for the maintainer's meeting of 8 Dec 2026 did not depend on it. |
| 4 | Tests, wiki page *Editor* (replaces *VS Code and Explorer*), DESIGN.md, REQUIREMENTS.md, release notes, `docs/readme-next/README.md`. |
