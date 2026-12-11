# Wiki pages that are not published yet

`docs/wiki/` is published to the GitHub wiki on every push, and packed into the app's help (*Help & wiki*) by every release build. Pages for a version that
is **not released yet** wait here, so they don't go online too early (maintainer's decisions 2026-11-20 and 2026-11-23):

- **1.0** (history): its pages were moved into `docs/wiki/` when 1.0 was released on 26 Nov 2026.
- **Later versions:** one folder per version, e.g. `v1.0.2/`. Put new or changed pages for that version
  there (whole pages, same file names as in `docs/wiki/`; a changed `_Sidebar.md` too). The release of that version moves the
  folder's pages into `docs/wiki/` and deletes the folder — then the wiki is published.

Edit wiki text for a coming version here, not in `docs/wiki/`.

1.0.1 is out (26 Nov 2026), 1.0.2 (7 Dec 2026), 1.0.3 and 1.0.4 (both 8 Dec 2026): their pages are in `docs/wiki/`.

**Waiting: `v1.0.4.1/`** — plan Any LLM (`docs/plans/ANY-LLM.md`), fast track. The new page `LLM.md` replaces `Claude.md`: when 1.0.4.1 is
released, delete `docs/wiki/Claude.md` too (every page that linked `[[Claude]]` links `[[LLM]]` in this folder).

**When the unused VS Code part is taken out of the program** (plan EDITOR, part 8, step 3): `docs/wiki/Security.md` names "the VS Code token" among the app-private files — take those words out then, and clean the VS Code parts of `docs/DESIGN.md`.
