---
name: write-plan
description: Use when the maintainer asks for a new feature or an upgrade and a plan must be written in docs/plans/ in his fixed 8-part format.
---

# Write a plan (format decided by the maintainer 2026-11-19)

The **functions come from the maintainer** — never plan from your own guess; ask first what it should do.

## The file `docs/plans/<NAME>.md` has exactly these parts, in this order

(`docs/plans/` holds only open plans; released or replaced ones are in `docs/plans/done/`.)

1) Name:
2) Planned release version:
3) Feasible? Checked per function, with the result (simple list)
4) Description
5) Open points, only about this feature
6) Decisions, only about this feature
7) Risks
8) Detail workflow

## Rules

- Anything that is not the maintainer's own words or decision (design details, extra checks, extra steps, suggestions)
  goes into **5) Open points** as a question — never into 4, 6 or 8 as if decided.
- **5) Open points** holds only questions the maintainer has to answer so that you can build — each written as a question,
  about what the user experiences. He describes the workflow and how it feels for the user; how it is built is your job. Your
  own technical choices are not open points: they go into part 8, marked as chosen by you (maintainer, 8 Dec 2026).
- **7) Risks** holds only what can go wrong with the feature itself once it is built and tested. Not risks: how an outside
  service works, what the user decides himself, and your own work (something could break while building, tests to rewrite,
  the order of building) — you check and decide that yourself. He rates each risk; never write a rating for him (9 Dec 2026).
- **7) Risks** holds what can go wrong with the feature itself; he rates each one. Not risks: how an outside service
  works (content leaves the PC, it costs money, it can be down) and what the user decides himself (maintainer, 9 Dec 2026).
- Before showing the plan, list yourself what in it was not requested.
- A check must make sense: it tries the real thing (the real app, the real service as far as it can be reached). A check
  against a stand-in that you build yourself from a documentation only shows that the stand-in agrees with what you read
  (maintainer, 9 Dec 2026).
- Every function needs a **check** (a script in `docs/plans/checks/`, run by the workflow *Plan checks* on Windows + Linux)
  with its result in part 3. A function that is not checked or whose check failed can't be approved.
  MCP plans are the exception: no checks, but a wiki article is required.
- Screens: show them as pictures (`docs/plans/img/`), built from the existing look (`docs/LAYOUT-AND-DESIGN.md`).
- Before work starts the maintainer gets the open points and risks; nothing begins until he has seen them.
- Status line under the title: draft → **Ready 2 Deploy** (only when he approves) → "Released in X.Y.Z".
  A plan he changes after Ready 2 Deploy loses that state until the new part is checked and he approves again.
- An **upgrade** of an existing feature gets its own short plan "<Feature>: <upgrade>" that refers to the existing plan.
- Open a GitHub issue for it (label `enhancement`, milestone of the version).
