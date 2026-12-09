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
`docs/plans/checks/chat-openrouter-check.js`, run by the workflow *Plan checks* on Windows and Linux, against a stand-in
that answers as OpenRouter's documentation describes (decision 5). The real OpenRouter is not tried by it.

## 4) Description

The maintainer, 9 Dec 2026:

- "It is about the chat feature. Currently the default engine is Claude; an option is there where a user can set the
  engine to LM Studio. The user mentioned: why not OpenRouter."
- "The key should be stored like the secret, for example the Ticket system."

So the **Chat** gets a third choice for who answers: `engine: openrouter`. A model at OpenRouter (a service on the
internet that gives access to many models, paid per use) answers instead of Claude CLI or LM Studio. The user needs an
OpenRouter account with a key; Claude CLI and LM Studio are not needed for it.

## 5) Open points, only about this feature

None. (The two that stood here were answered by the maintainer on 9 Dec 2026: decisions 4 and 5.)

## 6) Decisions, only about this feature

| id | decision |
|---|---|
| 3 | That the chat and the files the model reads leave the PC is not a risk: it is how OpenRouter works, and it is the same with Claude (maintainer, 9 Dec 2026). So the chat shows no note about it. |
| 1 | The Chat gets a third engine: OpenRouter, next to Claude (default) and LM Studio (maintainer, 9 Dec 2026). |
| 2 | The OpenRouter key is stored like a secret, as the Ticket system does it (maintainer, 9 Dec 2026). |
| 4 | OpenRouter is like LM Studio in everything else — "yes, same permission" (maintainer, 9 Dec 2026): the model may read, create, change and delete files in the project and run commands; `permissions:` (`ask` / `auto` / `read-only`) works the same; `model:` names the model; a clear message in the chat when OpenRouter can't be reached, the key is missing or the model does not exist (plan LMSTUDIO, decisions 3, 6, 8, 9). |
| 5 | There is no OpenRouter key for the check, and none is needed: "OpenRouter is good documented on the web" (maintainer, 9 Dec 2026). So the check runs against a stand-in that answers as OpenRouter's documentation describes. |
| 6 | What it costs is managed by whoever owns the key: "the usage is managed by the maintainer, so the maintainer has to set a limit to the key" (maintainer, 9 Dec 2026). The app sets no limit. |

## 7) Risks

The maintainer rates each risk himself: 1 major, 2 normal, 3 minor. A plan with a major risk gets into no release.

| # | Risk | What takes it down | Rating by the maintainer |
|---|---|---|---|
| 2 | It costs money per use, and the app sets no limit. The model can work through many steps by itself; every step is paid | Whoever owns the key sets a limit on it at OpenRouter (decision 6; OpenRouter offers a credit limit per key); said in the wiki page | not rated yet (the maintainer said who manages it, decision 6, but gave no number) |
| 3 | How good it is depends on the model. Cheap or free models often handle the file tools badly | The wiki page says so and that a model must be able to use tools | not rated yet |
| 4 | Someone writes the key itself into `project.yaml` instead of the placeholder — with Working together that file is shared with everyone | The app does not use a key that stands in the file itself and says how to do it right (part 8) | not rated yet |
| 5 | OpenRouter is an outside service: it can change, be slow or be down | A clear message in the chat (decision 4) | not rated yet |

Risk 1 (the chat and the files the model reads leave the PC) was taken out on the maintainer's word on 9 Dec 2026 (decision 3); the numbers of the other risks stay as they were. With it went the open point about a note in the chat.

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
  (`https://openrouter.ai/api/v1/chat/completions`) and the key sent along with every request (`Authorization: Bearer <key>`).
  Both are read from OpenRouter's documentation on 9 Dec 2026 (<https://openrouter.ai/docs/api/reference/authentication>), not tried.
- The key is taken from the app's secrets at the moment of the request (`${secret:…}`, as `glpi.rs` does it for the
  Ticket system). It is never written into the project folder, a chat file or a log.
- A key that stands in `project.yaml` itself (not as `${secret:…}`) is not used: the chat says that the key belongs under
  Settings → Secrets (risk 4).
- No new screen and no layout change: the setting is made in `project.yaml`, like `engine: lmstudio`.
- Documents: the wiki page of the Chat (how to set it, that it is paid per use, that the model must be able to use tools), the release notes,
  `docs/DESIGN.md`.

By the plan rules: the check, when the maintainer says so → results into part 3 → he rates the risks → he approves
(Ready 2 Deploy) → build.
