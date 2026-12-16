# Plan: Skill catalog

**Draft** (16 Dec 2026) — from `docs/LIST.md`, point 3.

**Depends on plans REPO-STRUCTURE and RUST-COMPLETE:** built only after both are done; all paths below are the new ones.

## 1) Name

Skill catalog

## 2) Planned release version

Not set.

## 3) Feasible? Checked per function, with the result

Not run yet — checks run only at the maintainer's word. Both checks use the real app and the real repository.

- A. The catalog shows the default skills as a folder tree, the folders are the categories — **not checked**. Check: it shows `openscad` → `rack` → `homelab` and `homelab-matx` from `default/skills/`.
- B. The user selects skills and downloads only those — **not checked**. Check: `homelab` is selected and downloaded; it is on disk, `homelab-matx` is not.

Checked: 0 · Failed: 0 · Unchecked: 2

## 4) Description

The maintainer, 16 Dec 2026: "Download default" for skills downloads all default skills at once. It becomes a catalog
where the user selects the skills and downloads what he wants. The folder structure in `default/skills/` builds the
categories (example: `openscad/rack/homelab/`). A skill's file `skill.md` is accepted in lower or capital letters.

## 5) Open points, only about this feature

None.

## 6) Decisions, only about this feature

| id | decision |
|---|---|
| 1 | "Download default" for skills becomes a catalog; the user selects and downloads only what he wants (16 Dec 2026). |
| 2 | The folders in `default/skills/` are the categories (16 Dec 2026). |
| 3 | A skill is found by its file `skill.md` in lower or capital letters (16 Dec 2026). |

## 7) Risks

None.

## 8) Detail workflow

For an LLM, step by step. Work on `main` only.

1. **Picture** of the catalog in the look approved for RUST-COMPLETE, for his approval.
2. **Build** it in the Skills tab in place of "Download default": the folder tree of `default/skills/`, tick the skills,
   download only those.
3. **Docs:** update every document that names "Download default" for skills.
4. **The check** of part 3, at his word.
