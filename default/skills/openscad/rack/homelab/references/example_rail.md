# Prompt template: Rack rail for IKEA Kallax

```
Project: Homelab Rack
Part: Rail
Tool: OpenSCAD. Save the .scad file and the STL file in the folder media/.

TASK
Model ONE vertical rack rail that fits inside ONE IKEA Kallax box.
The same part is used twice: the second rail is the identical part
turned upside down (the EIA-310 hole pattern is symmetric per U).

FIXED FACTS
- IKEA Kallax box, inner size: 330 mm wide x 330 mm high x 390 mm deep.
- Rail type: normal 19" rack rail with the standard EIA-310 hole pattern.

RAIL GEOMETRY (standard values, do not change)
- Rack unit: 1U = 44.45 mm.
- Rail length: the largest whole number of U that fits in the box height:
  7U = 311.15 mm.
- Holes: square, 9.5 x 9.5 mm, one hole column.
- Hole positions per U, measured from the bottom of that U:
  6.35 mm, 22.225 mm, 38.1 mm. Pattern starts at the bottom end of the rail.
- Profile: plain L-angle like a normal steel rack rail, 2 mm thick,
  front face 20 mm wide (holes centred on it), side flange 20 mm deep.
  20 mm and 20 mm are OUTER dimensions (thickness included).
  Only 90 degree angles.
- Rail ends: cut straight, 90 degrees to the rail axis.

PLACEMENT (for the assembly view only)
- Rails stand vertically on the floor of the box, front face flush
  with the front edge of the box.
- One rail against the right inner wall, the same part turned upside
  down against the left inner wall.
- The distance between the rails is set by the box width.
  It is intentionally NOT the 19" device width. Do not change it,
  do not suggest 10" or any other rack width.

OUT OF SCOPE - do not add, do not ask about
- Manufacturing method, material, 3D-printing adaptations,
  print orientation, splitting, supports.
- Nuts, nut traps, threads, inserts, extra screw holes, fixing to the box.
- Gussets, chamfers, fillets, teardrops, notches, text, logos.
- Clearance or play values.
- A separate left/right model.

OUTPUT
- One .scad file with every dimension as a named variable at the top.
- One module rail(); a variable selects: rail | assembly.
- STL file: rail.stl (make it 2x).
- Cutting solids overlap the material by 0.01 mm (modelling aid only,
  not a clearance, does not change the part).
- If a value is still missing: use the value of a common standard
  19" steel rack rail, write it as a comment in the .scad file,
  and list it in your answer. Do not invent features.
```

## Values to adapt for other projects
- Box inner size (330 x 330 x 390 mm)
- Number of U (follows from box height: floor(height / 44.45))
- Profile: thickness 2 mm, front face 20 mm, side flange 20 mm
