# Fill-out template: one part for OpenSCAD

How to use:
1. Copy this file, name it `<part>_<place>.md` (e.g. `rack_bezel_kallax.md`).
2. Replace every `[...]` with a value. Delete lines/sections that do not apply.
3. Check the FILL-IN CHECKLIST at the bottom, then delete it.
4. Give ONLY the block between the ``` marks to a NEW chat (one part per chat).

```
Project: [project name]
Part: [part name]
Tool: OpenSCAD. Save the .scad file and the STL file in the folder [media/].

TASK
Model [ONE] [part description] that [what it does / where it goes].
[If the same part is used several times: "The same part is used [n]x:
 [how, e.g. turned upside down / mirrored / side by side]."]

FIXED FACTS
- Environment: [e.g. IKEA Kallax box, inner size W x H x D mm].
- Standards: [full name, e.g. EIA-310 19" hole pattern] - list the values used:
  [e.g. 1U = 44.45 mm, holes at 6.35 / 22.225 / 38.1 mm per U].
- Connected parts (already built, do not change them) - repeat every value
  this part depends on:
  - [part name]: [shape, size, position, hole positions, faces it touches].
- External objects (device, pipe, ...) - with source of the values:
  - [object name, model number]: [W x H x D mm], [weight kg],
    [feature positions: feet, ports, vents, screw holes ...]
    Source: [datasheet name / measured by me].

PART GEOMETRY
- Basic shape: [e.g. plain flat rectangular plate / L-angle / tray].
- Overall size: [W] x [H] x [D] mm, thickness [t] mm.
  [Say which dimensions are OUTER / INNER.]
- Angles and edges: [e.g. only 90 degree angles, sharp corners].
- Features - each one with shape, size, number and position (from a named edge):
  - [feature]: [shape], [size], [count], [position from which edge].
  - [feature]: ...

PLACEMENT (for the assembly view only)
- [Where the part sits, which face touches which face.]
- [Which other parts are shown in the assembly, with their values.]
- [Anything intentionally NOT standard: "This is intentionally X.
   Do not change it, do not suggest Y."]

OUT OF SCOPE - do not add, do not ask about
- Manufacturing method, material, 3D-printing adaptations,
  print orientation, splitting, supports.            [delete if relevant]
- Fasteners: screws, nuts, cage nuts, threads, inserts.
- Chamfers, fillets, countersinks, gussets, teardrops, notches, text, logos.
- Openings not listed under PART GEOMETRY.
- Clearance or play values.                          [or give them as features]
- Changing connected parts.
- [anything else you do NOT want]

OUTPUT
- One .scad file ([name].scad), every dimension as a named variable at the top.
- One module [name](); a variable selects: [name] | assembly.
- STL file: [name].stl ([part only]).
- Cutting solids overlap the material by 0.01 mm (modelling aid only,
  not a clearance, does not change the part).
- If a value is still missing: use the value of a common [named standard part,
  e.g. "standard 1U 19-inch blank panel"], write it as a comment in the .scad
  file, and list it in your answer. Do not invent features.
```

## FILL-IN CHECKLIST (delete before use)
- [ ] No `[...]` left.
- [ ] Every dimension is a number with a unit - no "fits", "about", "standard size".
- [ ] Every standard is named in full, and the values used are written out.
- [ ] Every feature has shape, size, count AND position.
- [ ] Connected parts: all values this part depends on are repeated here
      (a new chat does not know the other part or its prompt).
- [ ] External objects: dimensions come from a datasheet or a measurement, source written.
- [ ] Identical / symmetric parts: modelled once, use described.
- [ ] OUT OF SCOPE lists everything you do not want (look at old scrap for ideas).
- [ ] The fallback names a real standard part that fits THIS part.
- [ ] The part is ONE solid: all elements joined over full faces (no edge or point contact).
- [ ] Nothing in the prompt contradicts itself (e.g. "held by the box" + "play").
- [ ] Nothing left over from the template you copied (TASK, OUTPUT, fallback match this part).
