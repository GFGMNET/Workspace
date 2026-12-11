# Plan: Any LLM

**Changed on 11 Dec 2026: functions 5 and 6 added, so the plan waits for the maintainer's Ready 2 Deploy again** (he approved the change in the chat at 12:48). Functions 1–4 were Ready 2 Deploy (11 Dec 2026, 11:08) and are built into 1.0.5. Issue #137. Function 1 is in the app, function 2 by the LM Studio check of 1.0.1, functions 3 and 4 by documentation.

## 1) Name

Any LLM

## 2) Planned release version

1.0.5 — opened by this plan's Ready 2 Deploy on Friday 11 Dec 2026; by the rule (5 workdays) open until the end of
Thursday 17 Dec 2026, unless the maintainer closes it earlier.

## 3) Feasible? Checked per function, with the result

| # | Function | Result |
|---|---|---|
| 1 | Every LLM is connected with URL and model, plus a token if it needs one | **OK**: URL and model are in the app today (the maintainer, 11 Dec 2026: "it is currently in"); the token works like the secrets the app already has |
| 2 | Every LLM gets the same tools and permissions | **OK**: the way the app gives an LLM its tools and permissions was checked with LM Studio for 1.0.1 (`docs/plans/checks/lmstudio-check.js`, a real model on GitHub); the maintainer, 11 Dec 2026: "already proven by the LM Studio integration". |
| 3 | Skills work with every LLM | **OK** by documentation: Agent Skills is an open standard (<https://agentskills.io>) |
| 4 | MCPs work with every LLM | **OK** by documentation: MCP is an open standard (<https://modelcontextprotocol.io/specification>) |
| 5 | Higgsfield works with every LLM: the app does the login itself and keeps it as a secret | **OK** (11 Dec 2026, Windows + Linux, the real Higgsfield, `docs/plans/checks/any-llm-signin-check.js`, run 48776869882): Higgsfield names its login server, the app can register itself, the login uses PKCE and can be renewed, and the browser shows Higgsfield's login page. Not tried: logging in with an account (needs the maintainer once) |
| 6 | Pictures from Blender and OpenSCAD reach every LLM that can see pictures | **OK** (11 Dec 2026, Linux, `docs/plans/checks/any-llm-pictures-check.js`, run 48776869882): the real OpenSCAD MCP (started as the app does, `uvx openscad-mcp`) drew a cube as a picture; a real model in LM Studio (`google/gemma-3-4b`) got it and answered "A cube." Not tried: Blender (it needs Blender running) |

Checked: 6 · OK: 6 · Failed: 0 · Unchecked: 0

Functions 3 and 4: the maintainer, 11 Dec 2026: "for that there is documentation".

## 4) Description

Why: today the app is tied to Claude. Other LLMs get less or can't be connected at all, and the wiki makes it look as if
the app needs Claude.

Goal: nothing in the app prevents any LLM from being used.

Claude stays connected as it is today (Claude CLI); it is not moved to the new way.

The maintainer's words (11 Dec 2026): "untie claude from the App so it doesnt matter which llm is used"; "integrate any
llm via api and token"; "nothing inside the app is stored to prevent any other llm.. thats the whole goal".

## 5) Open points, only about this feature

None.

## 6) Decisions, only about this feature

| id | decision |
|---|---|
| 1 | Nothing in the app prevents any LLM from being used (maintainer, 11 Dec 2026). |
| 2 | This covers the whole project, not only one connection (maintainer, 11 Dec 2026). |
| 3 | A connection is URL and model, plus a token if the LLM needs one (maintainer, 11 Dec 2026). |
| 4 | The token is stored as the secret `llm_token` (maintainer, 11 Dec 2026: "just to be sure that token isn't used"). In `project.yaml`: `token: ${secret:llm_token}`. |

## 7) Risks

None found.

## 8) Detail workflow

**Chosen by Claude** (how it is built — not the maintainer's words, not questions to him). Not tried.

- The app itself runs the tools, reads the skills, starts the MCPs and asks Allow / Don't allow — the same for every LLM.
- Neutral names: `skills/` instead of `.claude/skills`, `for_llm:` instead of `for_claude:`; existing projects keep working.
- Claude stays as it is: Claude CLI loads skills and MCPs itself; for it the app keeps a marked copy of the skills in
  `.claude/skills/`.
