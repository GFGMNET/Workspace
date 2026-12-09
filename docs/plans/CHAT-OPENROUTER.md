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

No check is written and none was started; that waits for the maintainer's word.

The maintainer, 9 Dec 2026: a feature needs checks, that is the rule — but a check against a stand-in that Claude builds
from the documentation makes no sense: it only shows that the stand-in agrees with what Claude read. So the check
(`docs/plans/checks/chat-openrouter-check.js`, workflow *Plan checks*, Windows and Linux) tries the real things:

- **Function 1, against the real OpenRouter:** the address answers; the list of models can be read; a request without a
  key is turned down for the missing key — not for a wrong address or a wrong form; and with the maintainer's key (0 € on
  it) a model that costs nothing gives a whole answer, word by word, through the app.
- **Function 2, with the real app:** with `key: ${secret:openrouter-key}` in `project.yaml` and the key under Settings →
  Secrets, the app sends that key along with the request, and the key stands nowhere in the project folder or in a chat file.

Not shown by it: a model that costs money (the key has 0 € on it).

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
| 5 | At first: no OpenRouter key for the check, and none is needed — "OpenRouter is good documented on the web". Then, the same day (14:07): "i still think you don't need a key, but i made one", with 0 € on it (maintainer, 9 Dec 2026). The key is kept only as a secret of the GitHub repository (`OPENROUTER_KEY`), which he sets himself; it stands in no file. |
| 7 | A feature needs checks, but they must make sense: a check against a stand-in built from the documentation does not (maintainer, 9 Dec 2026). The check tries the real OpenRouter as far as it goes without a key, and the real app (part 3). |
| 6 | What it costs is managed by whoever owns the key: "the usage is managed by the maintainer, so the maintainer has to set a limit to the key" (maintainer, 9 Dec 2026). The app sets no limit. |

## 7) Risks

None.

Claude had listed five. The maintainer took all of them out on 9 Dec 2026: he understands what they say, but none of
them is a risk of this feature — "it is most like how the Claude integration works":

| What Claude had listed | The maintainer, 9 Dec 2026 |
|---|---|
| The chat and the files the model reads leave the PC | Not a risk: it is how OpenRouter works, the same as with Claude (decision 3). |
| It costs money per use, and the app sets no limit | No risk: costs and usage are managed by the user or by his manager, not by the app (decision 6). |
| How good it is depends on the model | No risk: the user decides the model. |
| Someone writes the key itself into `project.yaml` | No risk: it is what the user does, not the responsibility of the app. |
| OpenRouter can change, be slow or be down | Not a risk: the same case as Claude — if it is down it is not usable; that is the design. |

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
- A key written into `project.yaml` itself is treated as the Ticket system treats a token written there: the app does
  nothing special about it. Where the key belongs is said in the wiki page (the maintainer, 9 Dec 2026: what the user
  writes there is not the responsibility of the app).
- No new screen and no layout change: the setting is made in `project.yaml`, like `engine: lmstudio`.
- Documents: the wiki page of the Chat (how to set it, that it is paid per use, that the model must be able to use tools), the release notes,
  `docs/DESIGN.md`.

By the plan rules: the check, when the maintainer says so → results into part 3 → he approves (Ready 2 Deploy) → build.
