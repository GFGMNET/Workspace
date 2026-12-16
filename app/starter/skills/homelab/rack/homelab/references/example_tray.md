# Prompt: Mini PC tray (1U) for HP Pro Mini 400 G9 in IKEA Kallax

Generated with the `homelab` skill. Sources: user = user answer, rail = references/rack_kallax.md,
EIA-310 = standard, HP = datasheet, default = homelab skill default rule.

```
Project: Homelab Rack
Part: Mini PC tray
Tool: OpenSCAD. Save the .scad file and the STL file in the folder media/.

TASK
Model ONE 1U tray that holds one HP Pro Mini 400 G9 lying flat. The tray is
screwed onto the front faces of the two rack rails inside ONE IKEA Kallax box.
The front of the tray stays open.                                   (user)

FIXED FACTS
- IKEA Kallax box, inner size: 330 mm wide x 330 mm high x 390 mm deep. (user)
- Coordinates: X = 0 box centreline, Y = 0 box front edge (+Y into the box),
  Z = 0 box floor.
- Rails (already built, do not change them):                        (rail)
  - L-angle, 2 mm thick, front face 20 mm wide, side flange 20 mm deep
    (outer dimensions). Length 7U = 311.15 mm, standing on the box floor.
  - One rail against the left, one against the right inner wall.
  - Front faces lie at Y = 0 to 2 mm, from X = +/-145 to +/-165 mm.
    Free opening between the rail front faces: 290 mm.
  - Side flanges along the walls from Y = 0 to 20 mm.
  - Square holes 9.5 x 9.5 mm, hole centres at X = +/-155 mm
    (10 mm from the wall), 310 mm centre to centre.
- Hole pattern: EIA-310, 1U = 44.45 mm, holes at 6.35 / 22.225 / 38.1 mm
  from the bottom of each U.                                        (EIA-310)
- Device: HP Pro Mini 400 G9, W x D x H = 177 x 175 x 34 mm, 1.42 kg.
  Source: HP product specifications, HP Pro Mini 400 G9 (883R1EA),
  https://www.hp.com/ie-en/products/desktops/product-details/product-specifications/2101789926
  The PC lies flat, its front faces the front of the rack.         (user, HP)

PART GEOMETRY
Form: standard 1U cantilever rack shelf.                            (default)
All parts 2 mm thick. Only 90 degree angles, sharp corners.         (default)
- Bottom plate: 290 mm wide (X = -145 to +145), 175 mm deep
  (Y = 0 to 175), 2 mm thick (Z = 0 to 2).          (default: width = rail opening,
                                                       depth = device depth)
- Front ears (2x): vertical plates in front of the rail front faces,
  20 mm wide (X = +/-145 to +/-165), 44.45 mm high (Z = 0 to 44.45 = 1U),
  2 mm thick (Y = -2 to 0).                                         (default)
- Front strip: joins the ears and the bottom plate along the front edge,
  330 mm wide (X = -165 to +165), 2 mm deep (Y = -2 to 0),
  2 mm high (Z = 0 to 2). Nothing else at the front - the front stays open.
                                                                    (default: join)
- The tray is ONE solid: bottom plate, front strip and ears are joined over
  full faces.                                                       (default)
- Mounting holes in the ears: round, 6.5 mm (M6 clearance), 2 per ear,
  centres at X = +/-155 mm, Z = 6.35 mm and 38.1 mm.
                                    (default: EIA-310 19-inch hole pattern)

PLACEMENT (for the assembly view only)
- Tray in the bottom U of the rails (Z = 0 = box floor).            (default)
- Ears lie with their back face on the rail front faces.
- PC on the bottom plate: centred left-right (X = -88.5 to +88.5),
  PC front at Y = 0 (front edge of the plate), Y = 0 to 175,
  Z = 2 to 36.                                                      (default)
- Assembly shows: tray, both rails (geometry as in FIXED FACTS),
  PC as a plain box 177 x 175 x 34 mm.

OUT OF SCOPE - do not add, do not ask about
- Manufacturing method, material, 3D-printing adaptations,
  print orientation, splitting, supports.
- Raised edges, side walls, back wall, front panel, handles.
- Openings of any kind: ventilation, cable holes, cut-outs.
- Feet, stops, clamps, straps or anything that holds the PC.
- Screws, cage nuts, nuts, threads, inserts.
- Chamfers, fillets, bends/bend radii, countersinks, gussets, text, logos.
- Clearance or play values.
- Load or strength calculations, reinforcements.
- Changing the rails.

OUTPUT
- One .scad file (mini_pc_tray.scad), every dimension as a named variable at the top.
- One module mini_pc_tray(); a variable selects: mini_pc_tray | assembly.
- STL file: mini_pc_tray.stl (tray only).
- Cutting solids overlap the material by 0.01 mm (modelling aid only,
  not a clearance, does not change the part). Touching solids of the tray
  overlap by 0.01 mm so the tray is one solid.
- If a value is still missing: use the value of a common standard
  1U 19" cantilever rack shelf, write it as a comment in the .scad file,
  and list it in your answer. Do not invent features.
```
