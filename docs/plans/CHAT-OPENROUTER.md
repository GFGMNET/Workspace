# Plan: Chat: OpenRouter

**Draft** (9 Dec 2026) — not approved, nothing checked, nothing built. An upgrade of the Chat feature; it builds on
[LM Studio in the Chat](LMSTUDIO.md) (1.0.1).

## 1) Name

Chat: OpenRouter

## 2) Planned release version

1.0.5 — the open version. This request opened it on 9 Dec 2026, so by the rule (5 workdays) it is open until the end of
Tuesday 15 Dec 2026, unless the maintainer closes it earlier.

## 3) Feasible? Checked per function, with the result

| # | Function | Result |
|---|---|---|
| 1 | The Chat can be set to OpenRouter, as a third choice next to Claude and LM Studio | **not checked yet** |
| 2 | The OpenRouter key is stored as a secret, like the tokens of the Ticket system: `project.yaml` holds only a placeholder, the key is entered under Settings → Secrets and is never written into the project folder | **not checked yet** |

Checked: 0 · OK: 0 · Failed: 0 · Unchecked: 2

No check is written and none was started; that waits for the maintainer's word. It will be
`docs/plans/checks/chat-openrouter-check.js`, run by the workflow *Plan checks* on Windows and Linux.

## 4) Description

The maintainer, 9 Dec 2026:

- "It is about the chat feature. Currently the default engine is Claude; an option is there where a user can set the
  engine to LM Studio. The user mentioned: why not OpenRouter."
- "The key should be stored like the secret, for example the Ticket system."

So the **Chat** gets a third choice for who answers: `engine: openrouter`. A model at OpenRouter (a service on the
internet that gives access to many models, paid per use) answers instead of Claude CLI or LM Studio. The user needs an
OpenRouter account with a key; Claude CLI and LM Studio are not needed for it.

## 5) Open points, only about this feature

1. **Should OpenRouter be like LM Studio in everything else?** That would mean, as decided for LM Studio (plan LMSTUDIO,
   decisions 3, 6, 8, 9): the model may read, create, change and delete files in the project and run commands; the
   Chat's `permissions:` setting (`ask` / `auto` / `read-only`) works the same; `model:` names the model; and when
   OpenRouter can't be reached, the key is missing or the model does not exist, a clear message appears in the chat.
2. **Should the chat say, when OpenRouter is set, that the chat and the files the model reads leave the PC?** With LM
   Studio everything stays on the PC or in the own network; with OpenRouter it goes to OpenRouter and on to the company
   that runs the model (risk 1).
3. **For the check: is there an OpenRouter key that may be used for it?** It would be stored as a secret in the GitHub
   repository, not in any file. Without a key the check can only run against a stand-in that answers like OpenRouter —
   that shows the app's side works, not that the real OpenRouter accepts it.

## 6) Decisions, only about this feature

| id | decision |
|---|---|
| 1 | The Chat gets a third engine: OpenRouter, next to Claude (default) and LM Studio (maintainer, 9 Dec 2026). |
| 2 | The OpenRouter key is stored like a secret, as the Ticket system does it (maintainer, 9 Dec 2026). |

## 7) Risks

The maintainer rates each risk himself: 1 major, 2 normal, 3 minor. A plan with a major risk gets into no release.

| # | Risk | What takes it down | Rating by the maintainer |
|---|---|---|---|
| 1 | The chat and the files the model reads leave the PC: they go to OpenRouter and on to the company that runs the model. Users with client data may not want that | It is only on when the user sets `engine: openrouter` himself; open point 2 (a note in the chat) | not rated yet |
| 2 | It costs money per use, and the app sets no limit. The model can work through many steps by itself; every step is paid | The user can set a spending limit on his key at OpenRouter; said in the wiki page | not rated yet |
| 3 | How good it is depends on the model. Cheap or free models often handle the file tools badly | The wiki page says so and that a model must be able to use tools | not rated yet |
| 4 | Someone writes the key itself into `project.yaml` instead of the placeholder — with Working together that file is shared with everyone | The app does not use a key that stands in the file itself and says how to do it right (part 8) | not rated yet |
| 5 | OpenRouter is an outside service: it can change, be slow or be down | A clear message in the chat (open point 1) | not rated yet |

## 8) Detail workflow

**Chosen by Claude** (how it is built — not the maintainer's words, not questions to him). Not checked.

What the user does:

1. Gets a key at OpenRouter and enters it in Workspace under **Settings → Secrets**, with the name `openrouter-key`.
2. Writes into `project.yaml`:

   ```yaml
   chat:
     engine: openrouter
     model: <the model's name as OpenRouter lists it>
     key: ${secret:openrouter-key}
   ```

3. Uses the Chat as before.

How it works:

- The Chat's LM Studio part already talks to a model in the common "OpenAI style" and gives it the app's own tools.
  OpenRouter speaks the same style. So OpenRouter uses that same part of the program, with OpenRouter's address
  (`https://openrouter.ai/api/v1` — to be confirmed by the check) and the key sent along with every request.
- The key is taken from the app's secrets at the moment of the request (`${secret:…}`, as `glpi.rs` does it for the
  Ticket system). It is never written into the project folder, a chat file or a log.
- A key that stands in `project.yaml` itself (not as `${secret:…}`) is not used: the chat says that the key belongs under
  Settings → Secrets (risk 4).
- No new screen and no layout change: the setting is made in `project.yaml`, like `engine: lmstudio`.
- Documents: the wiki page of the Chat (how to set it, what it costs, that content leaves the PC), the release notes,
  `docs/DESIGN.md`.

By the plan rules: the open points → the check, when the maintainer says so → results into part 3 → he rates the risks
→ he approves (Ready 2 Deploy) → build.
