---
name: homelab
description: Turn a user's plain-language description of a simple homelab rack part (rack rails, bezels, blank/keystone panels, device trays, cable managers ...) into a complete, unambiguous OpenSCAD build prompt by asking 5 simple questions. Use when the user invokes /homelab or wants to describe a new rack part to be modelled in OpenSCAD so that a later build produces exactly what was requested. Not for complex systems (PC builds, mainboard cases, power supplies, airflow and connector planning).
---

# homelab - rack part prompt generator

Goal: a build prompt so complete that a NEW chat builds exactly the requested part -
nothing more, nothing missing, no guessing. This skill only WRITES the prompt. It does not build.

## Scope

IN scope: simple single rack parts - one part, one prompt. The answers do not lead to
new questions (rails, bezels, blank/vented/keystone panels, trays for one device lying or
standing, cable managers, simple holders).

OUT of scope: systems whose answers open new questions (question cascades), e.g.
- PC / mainboard builds (micro ATX, ITX ...) with CPU cooler, PSU, expansion cards,
- airflow planning, connector planning (power, HDMI, USB, RJ45 front or back),
- mains power, power supplies, active cooling.
If the description is out of scope: write NO prompt. Tell the user it is outside the
scope of /homelab, give the reason, and that it needs a separate process/skill.
Edge-case skills: micro ATX mainboard -> /homelab-matx.

## Steps

1. **Ask the 5 questions** in `references/questions.md`
   (project, part, rack size, height in U, description). Nothing else at this stage.
   Then check the Scope above.

2. **Resolve the rack context** from questions 3 and 4:
   - IKEA Kallax (1 box): use `references/rack_kallax.md` (box and rail values, built in).
     If the user names another existing part the new part touches, ask for its prompt
     file and copy the needed values from it.
   - 10" / 19" rack: use the standard widths of that rack, write the values out with the source.
   - Custom: use the user's W x H x D.
   - Height: n x 44.45 mm (1U = 44.45 mm, EIA-310), or calculated (rule R9).

3. **Holes - default rule:** if the user says nothing about holes, ALWAYS use the
   19" EIA-310 hole pattern: holes at 6.35 / 22.225 / 38.1 mm from the bottom of each U.
   - Rails: square holes 9.5 x 9.5 mm.
   - Parts screwed onto the rails: round 6.5 mm holes (M6 clearance) at 6.35 and 38.1 mm
     of each U, horizontally in line with the rail holes.
   Write this into the prompt as "default: EIA-310 19-inch hole pattern".

4. **Devices with an exact model name** (e.g. "HP Pro Mini 400 G9"):
   do a web search for the dimensions (W x H x D) and weight. Prefer the manufacturer's
   datasheet (e.g. HP QuickSpecs). Write the values into FIXED FACTS with the source
   (document name + URL). If no reliable value is found, or sources disagree:
   ask the user (step 5) - do not guess. No model name -> ask for the dimensions.

5. **General rules R1-R9 - valid for EVERY part type.** Design values the user did not give
   are NOT gaps. Take them from these rules and mark them "rule R<n>" in the prompt.
   The rules do not depend on the part type (bezel, tray, cable manager, panel, mount ...).

   - **R1 Not mentioned = not there.** No edges, walls, openings, vents, cut-outs, feet,
     stops, labels, reinforcements, clearances unless the user mentioned them.
   - **R2 Interface = the rails.** Every part (except the rails themselves) attaches with
     ears on the rail front faces: 2 ears, each as wide as the rail front face, as high as
     the part (U count), with the hole default from step 3.
   - **R3 Envelope.** Width = rack opening between the rail front faces. Height = U count.
     Depth = depth of the device the part carries; no device -> no depth (flat front part).
   - **R4 Simplest form.** Only flat plates, 2 mm thick, joined at 90 degrees.
     Use the fewest plates that fulfil the description.
   - **R5 Position.** Everything centred left-right; devices and features front-aligned
     (front of device at the front edge of the part).
   - **R6 One solid.** Every element joined to the others over a full face, never only
     along an edge or at a point. If elements would only touch, add the smallest joining
     plate and mark it "rule R6: join". Joined solids overlap by 0.01 mm.
   - **R7 Unknown part type.** Name the closest standard rack accessory
     (e.g. "1U cable management bar", "1U keystone patch panel") and use its basic form.
     Use its standard feature values ONLY if they come from a named standard or a sourced
     datasheet; otherwise the value is a function gap (see below).
   - **R8 Repeated features** (n jacks, n slots, n devices ...): evenly spaced across the
     usable width (between the ears), centred, the gap between features equal to the gap
     to the outer edges.
   - **R9 Calculated height.** If question 4 is "calculate" (or unknown): add up the stack
     in the chosen orientation (question D1): plate thickness + device height + ...,
     U = round up (sum / 44.45 mm). Write the sum and the result into the prompt.
     If the user gave a U count and the stack does not fit: contradiction -> question.

   **Questions - only these, only once:**
   - Device question D1 (horizontal / vertical) from `references/questions.md` -
     first in the list, only if the part holds a device and the description does not say it.
   - Device dimensions when no exact model name is given (or the web search finds no
     reliable value).
   - Function gaps: a feature the user DID mention, whose size or count cannot be taken
     from the answers, a named standard, a datasheet or R1-R9.
   - A contradiction between the description and the rules or the space
     (e.g. device higher than the U count).
   - Anything unclear: a word or sentence in the answers that can really mean two
     different parts. Ask which one - never pick one silently.
     NOT unclear: the name of a known standard rack part (e.g. "cable manager with
     brushes" = standard 1U brush panel; "patch panel"; "blank panel"). Take the standard
     part (R7) and do not invent alternatives to ask about.
   Collect them into ONE list, each with an example answer. **At most one round.**
   If an answer would open new questions (a cascade), the part is out of scope (see Scope).
   If the user answers "you decide" or leaves a point open: apply the rules, mark the
   value "rule-based, not confirmed by user", and finish. Never ask about features the
   user did not mention.

6. **Write the prompt** in exactly the format of `references/template.md`
   (header, TASK, FIXED FACTS, PART GEOMETRY, PLACEMENT, OUT OF SCOPE, OUTPUT).
   See `references/example_rail.md`, `references/example_bezel.md` and
   `references/example_tray.md` (device tray with sourced device data and defaults).
   - Copy every value from connected-part prompts into FIXED FACTS - the build chat
     will not see those files.
   - Mark every value that is not a direct user answer with its source
     (standard, connected part, datasheet URL, default rule).
   - Never add features, standards, materials, manufacturing methods, clearances or
     fasteners the user did not mention. Never carry over assumptions from earlier tasks
     in the chat. Everything not wanted goes into OUT OF SCOPE.
   - Identical or symmetric parts: model one and describe how it is reused.

7. **Always include the fixed OUTPUT rules:**
   - one .scad file, every dimension a named variable at the top
   - one module + part selector (`<part>` | `assembly`)
   - STL of the part only, in `media/`
   - cutting solids overlap the material by 0.01 mm (modelling aid, not a clearance)
   - fallback rule naming a real standard part that fits THIS part

8. **Check** the prompt against the FILL-IN CHECKLIST in `references/template.md`
   and report each point as pass / fail. Fix fails before saving.
   Fit check with numbers: add up every stack (plate thickness + device height + ...)
   and compare it with the U height, width and depth limits. Write the sums into the answer.

9. **Save** the prompt as `prompts/<part>_<rack>.md` (e.g. `prompts/rack_bezel_kallax.md`).
   Tell the user: give the block between the ``` marks to a NEW chat to build the part.
