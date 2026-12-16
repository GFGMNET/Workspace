# Element list - which answer creates which element (rule M1)

The micro ATX mount is ONE part. These are its elements, all joined into one solid (R6).
Only elements that follow from an answer. Question numbers refer to `question_tree.md`.

| Element | Created when | Joined to / values from |
|---|---|---|
| Ears | always | rails (R2, EIA-310 holes) |
| Bottom plate | always | ears; size from the stack / fit check (M2) |
| Board mounting (standoff holes / standoffs) | always | bottom plate; hole positions from the microATX spec |
| Front face | always | ears / bottom plate; full width x U height; mainboard section left, panel section right (M3); elements of 5.2 = front in the panel section (M5); vents in the free area (always) |
| Rear face | always | bottom plate; same layout; elements of 5.2 = rear in the panel section; vents in the free area (always) |
| PSU holder | 3.1 = ATX or SFX inside | bottom plate; PSU mounting holes from the design guide |
| Power brick holder | 3.1b = yes | bottom plate; brick size |
| Card bracket openings | 2.2 = cards | panel on the side from 5.2; slot pitch / bracket positions from the spec |
| Drive holder | 2.3 = drives | bottom plate; SFF drive mounting holes |
| Fan openings + fan holes | 4.2 = fans | front or rear face (from 4.2a); hole spacing from the fan datasheet |
