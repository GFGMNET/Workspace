---
name: homelab-matx
description: Edge-case skill for mounting a micro ATX mainboard (with CPU, cooler, PSU, cards, airflow, connectors) in a homelab rack. Runs a fixed multi-round interview, then writes ONE complete OpenSCAD build prompt for the mount - one part. Use when the user invokes /homelab-matx or wants to put a micro ATX board into the rack. Simple single parts go to /homelab instead.
---

# homelab-matx - micro ATX rack mount prompt generator

Goal: ONE complete, unambiguous build prompt for the micro ATX mount, so that a NEW chat
builds exactly what was requested. The mount is ONE part (one solid, rule R6):
tray, board holder, panels, PSU holder etc. are elements of that part, not separate parts.
This skill only WRITES the prompt. It does not build.

Difference to /homelab: a micro ATX build is a system. Answers open new questions
(question cascade). This skill knows the whole cascade in advance:
`references/question_tree.md`. Ask round by round; never ask outside the tree.

## Steps

1. **Interview** - follow `references/question_tree.md`, round 1 to 5, in order
   (frame, components, power, airflow, panel).
   - Show each round as one list, every question with its options and an example.
   - Skip questions already answered and branches that do not apply.
   - An answer outside the listed options ("other ...") that the tree does not cover:
     stop, say it is outside the scope of /homelab-matx, name the point.

2. **Standards and devices** - see `references/standards.md`.
   - Every standard value (board size, mounting holes, I/O aperture, PSU sizes, slot pitch)
     must come from a NAMED, sourced document: web search, prefer the official
     specification; write document name + URL into the prompt.
   - Named device models (cooler, PSU, cards, fans): web search for dimensions,
     manufacturer datasheet preferred, with source.
   - No reliable source found or sources disagree: ask the user (measure) - never guess.

3. **Rules** - apply `references/rules.md` (hole default, device web search, R1-R9).
   Rack size IKEA Kallax: use `references/rack_kallax.md` (box and rail values). Plus:
   - **M1 Element list from the answers.** Build the list of elements of the ONE part with
     `references/elements.md`. Only elements that follow from an answer. Nothing else.
     All elements are joined into one solid (R6).
   - **M2 Stack and fit.** Add up every height/width/depth stack with numbers
     (tray plate + standoffs + board + cooler, PSU, cards ...). Calculate U = round up
     (height / 44.45 mm) unless the user gave a U count; then check it fits.
     Any misfit is a question (one more round), never a silent change.
   - **M3 Layout and vents - derived, never asked.**
     - The mount fills the rack opening completely left to right, height = U count.
     - Front view layout (vertical AND horizontal): mainboard section LEFT,
       panel section RIGHT. Elements from round 5 sit in the panel section of the
       front or rear face.
     - Front face and rear face are always there.
     - Airflow is always front-back: vents in the front AND the rear face, always.
       Vents fill the face area not used by elements. The airflow direction is not asked.
     - Never ask about or model how elements are connected (cables, extensions, routing).
   - **M5 Panel elements are standard elements.**
     USB / HDMI / DisplayPort / RJ45 / audio / other data connectors = keystone modules;
     power button = small momentary panel push button, 12 mm;
     power inlet = the default panel-mount connector for the chosen power supply
     (web search, e.g. IEC 60320 C14 inlet).
     Cut-out sizes: web search for a manufacturer datasheet of that element, with source.
     Several elements on one panel: spaced with R8. No questions about opening sizes.
   - **M4 Safety facts are stated, not solved.** If a PSU with mains power is inside:
     write into each prompt "PSU with mains voltage - the part only holds it; electrical
     safety is out of scope of the model". Do not add covers, earthing or vents by itself.

4. **Write ONE prompt** in the format of `references/template.md`.
   - PART GEOMETRY lists every element (M1) with shape, size, count and position.
   - FIXED FACTS lists the rails and all devices with every value the part depends on
     (the build chat sees nothing else), plus the interview answers.
   - Mark every value with its source: user / standard + URL / datasheet + URL /
     rule R<n> / rule M<n>.

5. **Check** the prompt against the FILL-IN CHECKLIST of the template and write
   the stack sums (M2) into the answer.

6. **Save** as `prompts/matx_mount_<rack>.md`.
   Tell the user: give the block between the ``` marks to a NEW chat to build the part.
