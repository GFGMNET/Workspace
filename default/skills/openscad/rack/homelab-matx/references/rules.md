# General rules (same as in the homelab skill - kept here so this skill is self-contained)

## Hole default
If the user says nothing about holes, ALWAYS use the 19" EIA-310 hole pattern:
holes at 6.35 / 22.225 / 38.1 mm from the bottom of each U.
- Parts screwed onto the rails: round 6.5 mm holes (M6 clearance) at 6.35 and 38.1 mm
  of each U, horizontally in line with the rail holes.
Write this into the prompt as "default: EIA-310 19-inch hole pattern".

## Devices with an exact model name
Web search for the dimensions (W x H x D) and weight. Prefer the manufacturer's datasheet.
Write the values into FIXED FACTS with the source (document name + URL). If no reliable
value is found, or sources disagree: ask the user - do not guess.
No model name -> ask for the dimensions.

## R1-R9
Design values the user did not give are NOT gaps. Take them from these rules and mark
them "rule R<n>" in the prompt.

- **R1 Not mentioned = not there.** No edges, walls, openings, vents, cut-outs, feet,
  stops, labels, reinforcements, clearances unless the user mentioned them
  (or a rule M<n> of this skill requires them).
- **R2 Interface = the rails.** The part attaches with ears on the rail front faces:
  2 ears, each as wide as the rail front face, as high as the part (U count),
  with the hole default.
- **R3 Envelope.** Width = rack opening between the rail front faces. Height = U count.
  Depth = depth of what the part carries.
- **R4 Simplest form.** Only flat plates, 2 mm thick, joined at 90 degrees.
  Use the fewest plates that fulfil the description.
- **R5 Position.** Centred left-right unless a rule M<n> sets the position;
  front-aligned.
- **R6 One solid.** Every element joined to the others over a full face, never only
  along an edge or at a point. If elements would only touch, add the smallest joining
  plate and mark it "rule R6: join". Joined solids overlap by 0.01 mm.
- **R7 Unknown element.** Name the closest standard element and use its basic form.
  Use standard values ONLY from a named standard or a sourced datasheet;
  otherwise it is a function gap (question).
- **R8 Repeated features** (n elements, n vents, n slots ...): evenly spaced across the
  usable width of their section, centred, the gap between features equal to the gap
  to the outer edges.
- **R9 Calculated height.** If the U count is "calculate": add up the stack in the chosen
  orientation, U = round up (sum / 44.45 mm). Write the sum and the result into the prompt.
  If the user gave a U count and the stack does not fit: contradiction -> question.

## Never ask
- about features the user did not mention,
- about the name of a known standard part (take the standard part, R7),
- about how elements are connected (cables, extensions, routing).
