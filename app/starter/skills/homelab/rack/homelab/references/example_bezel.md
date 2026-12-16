# Prompt template: Rack bezel (1U) for IKEA Kallax

```
Project: Homelab Rack
Part: Bezel
Tool: OpenSCAD. Save the .scad file and the STL file in the folder media/.

TASK
Model ONE rack bezel (flat front panel), height 1U, that is screwed onto
the front faces of the two rack rails inside ONE IKEA Kallax box.

FIXED FACTS
- IKEA Kallax box, inner size: 330 mm wide x 330 mm high x 390 mm deep.
- The rails (already built, do not change them):
  - L-angle, 2 mm thick, front face 20 mm, side flange 20 mm (outer dimensions).
  - Rail length: 7U = 311.15 mm, standing on the box floor.
  - One rail against the left and one against the right inner wall.
  - Front faces flush with the front edge of the box.
  - Square holes 9.5 x 9.5 mm, centred on the front face
    = hole centre 10 mm from the box wall.
  - EIA-310 hole pattern: 1U = 44.45 mm, holes at 6.35 / 22.225 / 38.1 mm
    from the bottom of each U.

BEZEL GEOMETRY
- Plain flat rectangular plate.
- Width: 330 mm (= Kallax inner width; this is the only width limit).
- Height: 1U = 44.45 mm.
- Thickness: 2 mm.
- Corners: sharp, only 90 degree angles.
- Mounting holes: 4 round holes, diameter 6.5 mm (M6 clearance), 2 per side.
  - Horizontal: hole centres 10 mm from the left and right edge
    (310 mm centre to centre) - matches the rail holes.
  - Vertical: hole centres 6.35 mm and 38.1 mm from the bottom edge
    (outer holes of the U; the middle hole 22.225 mm is not used).

PLACEMENT (for the assembly view only)
- Bezel lies with its back face on the front faces of the rails,
  i.e. in front of the box front edge.
- Bezel covers the bottom U of the rails (bottom edge of bezel = bottom of rails).
- Assembly shows the bezel and both rails (rail geometry as in FIXED FACTS)
  to check that the holes line up.

OUT OF SCOPE - do not add, do not ask about
- Manufacturing method, material, 3D-printing adaptations,
  print orientation, splitting, supports.
- Openings of any kind: ventilation, keystone, cable pass-through, device cut-outs.
- Handles, screws, cage nuts, nuts, threads, inserts.
- Chamfers, fillets, countersinks, text, logos.
- Clearance or play values (also not between stacked bezels).
- Changing the rails.

OUTPUT
- One .scad file (bezel.scad) with every dimension as a named variable at the top.
- One module bezel(); a variable selects: bezel | assembly.
- STL file: bezel.stl (bezel only).
- Cutting solids overlap the material by 0.01 mm (modelling aid only,
  not a clearance, does not change the part).
- If a value is still missing: use the value of a common standard
  1U 19" blank panel, write it as a comment in the .scad file,
  and list it in your answer. Do not invent features.
```

## Values to adapt for other projects
- Box inner width (330 mm) -> bezel width
- Rail hole distance from wall (10 mm) -> hole centres
- Thickness 2 mm, hole diameter 6.5 mm
- Height in U (1U = 44.45 mm); for nU: holes at 6.35 / 38.1 mm of each U
