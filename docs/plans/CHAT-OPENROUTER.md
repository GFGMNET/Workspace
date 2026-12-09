# Plan: Chat: OpenRouter

**Draft** (9 Dec 2026) — not approved, nothing built. Both functions are checked (9 Dec 2026, 14:18): OK. An upgrade of the Chat feature; it builds on
[LM Studio in the Chat](LMSTUDIO.md) (1.0.1).

## 1) Name

Chat: OpenRouter

## 2) Planned release version

1.0.5 — the open version. This request opened it on 9 Dec 2026, so by the rule (5 workdays) it is open until the end of
Tuesday 15 Dec 2026, unless the maintainer closes it earlier.

## 3) Feasible? Checked per function, with the result

| # | Function | Result |
|---|---|---|
| 1 | The Chat can be set to OpenRouter, as a third choice next to Claude and LM Studio | **OK** (trial version) |
| 2 | The OpenRouter key is stored as a secret, like the tokens of the Ticket system: `project.yaml` holds only a placeholder, the key is entered under Settings → Secrets and is never written into the project folder | **OK** (trial version) |

Checked: 2 · OK: 2 · Failed: 0 · Unchecked: 0

Checked on 9 Dec 2026 at the maintainer's word ("i set the key run the checks now"), on Windows and Linux, against the
real OpenRouter and the real app server: `docs/plans/checks/chat-openrouter-check.js`, workflow *Plan checks*
(`chat-openrouter`), run 48310067122. The maintainer's point of the same day: a check against a stand-in that Claude builds
from the documentation makes no sense — so nothing in this check plays OpenRouter.

"Trial version" means: the app server was built from the trial branch `check/chat-openrouter`, where the LM Studio part
of the chat was given OpenRouter's address and the key. That branch is not the build — the build follows Ready 2 Deploy.

What was tried, with the result (the same on Windows and Linux):

- **Function 1.** OpenRouter's address answers and lists its models (475; 13 of them cost nothing and can use tools). A
  request without a key is turned down for the missing key (401). OpenRouter accepts the maintainer's key (0 € on it).
  Through the app, a chat set to `engine: openrouter` got a whole answer from a model that costs nothing
  (`meta/muse-ember-1.1:free`), and the model created a file in the project folder with the app's tools.
- **Function 2.** With no key under Settings → Secrets the chat says that the key is missing and sends nothing. A made-up
  key entered under Settings → Secrets is the one that is sent: OpenRouter turns it down, and the chat says the key was not
  accepted. After the chats with the real key, the key stands in no file of the project folder and in no chat file, in no
  answer of the app and not in the app's output; `project.yaml` holds only `api_key: ${secret:openrouter-key}`.

Not shown by it: a model that costs money (the key has 0 € on it); the chat in the app's window (the check talks to the
app server, as the other chat checks do); "word by word" — the answer came in pieces, but a short one in only 2.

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

**Chosen by Claude** (how it is built — not the maintainer's words, not questions to him). Tried with the trial version (part 3).

What the user does:

1. Gets a key at OpenRouter and enters it in Workspace under **Settings → Secrets**, with the name `openrouter-key`.
2. Writes into `project.yaml`:

   ```yaml
   chat:
     engine: openrouter
     model: <the model's name as OpenRouter lists it>
     api_key: ${secret:openrouter-key}
   ```

3. Uses the Chat as before.

How it works:

- The Chat's LM Studio part already talks to a model in the common "OpenAI style" and gives it the app's own tools.
  OpenRouter speaks the same style. So OpenRouter uses that same part of the program, with OpenRouter's address
  (`https://openrouter.ai/api/v1/chat/completions`) and the key sent along with every request (`Authorization: Bearer <key>`).
  Both are read from OpenRouter's documentation on 9 Dec 2026 (<https://openrouter.ai/docs/api/reference/authentication>) and tried in the check.
- The line is called `api_key:`, not `key:` — found in the check: the app already uses the word `key` for the name of the tab itself.
- Still to do in the build (seen in the trial, not done there): the chat's input line says "Ask Claude" for OpenRouter (it should say "Ask the model", as for LM Studio), and the chat file notes `lmstudio` as its engine.
- The key is taken from the app's secrets at the moment of the request (`${secret:…}`, as `glpi.rs` does it for the
  Ticket system). It is never written into the project folder, a chat file or a log.
- A key written into `project.yaml` itself is treated as the Ticket system treats a token written there: the app does
  nothing special about it. Where the key belongs is said in the wiki page (the maintainer, 9 Dec 2026: what the user
  writes there is not the responsibility of the app).
- No new screen and no layout change: the setting is made in `project.yaml`, like `engine: lmstudio`.
- Documents: the wiki page of the Chat (how to set it, that it is paid per use, that the model must be able to use tools), the release notes,
  `docs/DESIGN.md`.

By the plan rules: the check is done and its results are in part 3 → he approves (Ready 2 Deploy) → build.
