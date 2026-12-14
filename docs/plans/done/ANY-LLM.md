# Plan: Any LLM

**Released in 1.0.4.1** (14 Dec 2026, fast track). Issue #137.

## 1) Name

Any LLM

## 2) Planned release version

1.0.4.1 (fast track).

## 3) Feasible? Checked per function, with the result

| # | Function | Result |
|---|---|---|
| 1 | Every LLM is connected with URL and model, plus a token if it needs one | OK: in the app |
| 2 | Every LLM gets the same tools and permissions | OK: LM Studio check, 1.0.1 (`../checks/lmstudio-check.js`) |
| 3 | Skills work with every LLM | OK: documentation (open standard, <https://agentskills.io>) |
| 4 | MCPs work with every LLM | OK: documentation (open standard, <https://modelcontextprotocol.io/specification>) |
| 5 | Higgsfield works with every LLM: the app does the login itself and keeps it as a secret | OK: real Higgsfield, Windows + Linux (`../checks/any-llm-signin-check.js`). Not tried: logging in with an account |
| 6 | Pictures from Blender and OpenSCAD reach every LLM that can see pictures | OK: real OpenSCAD MCP and a real model, Linux (`../checks/any-llm-pictures-check.js`). Not tried: Blender |

## 4) Description

Why: the app is tied to Claude; other LLMs get less or can't be connected at all.

Goal: nothing in the app prevents any LLM from being used. Claude stays connected as today (Claude CLI).

## 5) Open points, only about this feature

None.

## 6) Decisions, only about this feature

1. Nothing in the app prevents any LLM from being used.
2. This covers the whole project.
3. A connection is URL and model, plus a token if needed.
4. The token is stored as the secret `llm_token`.

## 7) Risks

None found.

## 8) Detail workflow

- The app runs the tools, reads the skills, starts the MCPs and asks Allow / Don't allow, the same for every LLM.
- Neutral names: `skills/`, `for_llm:`; existing projects keep working.
- Claude CLI keeps its own way; the app keeps a copy of the skills in `.claude/skills/` for it.
