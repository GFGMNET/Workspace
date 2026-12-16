# Question tree - micro ATX in the rack

Rounds are asked in order. Each round = one list. Skip what is already answered or
what a previous answer ruled out. "->" = the answer opens the listed follow-ups.

## Round 1 - frame
1.1 Project name? (only once per project) - Example: Homelab Rack
1.2 Rack size? IKEA Kallax (1 box, 330 x 330 x 390 mm) / 10" / 19" / custom W x H x D
1.3 Board orientation? horizontal (board lies flat) / vertical (board stands upright)
1.4 Height in U? number / "calculate"
1.5 Board model? model name / "don't know" (then only standard microATX values are used)

## Round 2 - components
2.1 CPU cooler? model name / height in mm / "boxed cooler of the CPU" (-> CPU model?)
2.2 Expansion cards?
    - none
    - low-profile cards   -> 2.2a
    - full-height cards   -> 2.2a
    2.2a How many, which slots, how many slot widths each? - Example: 1 card, slot 1, 2 slots wide
2.3 Drives (other than M.2 on the board)?
    - none
    - 2.5" -> how many?
    - 3.5" -> how many?

## Round 3 - power
3.1 Power supply?
    - ATX PSU inside              -> 3.1a
    - SFX PSU inside              -> 3.1a
    - external power brick / picoPSU   -> 3.1b
    - PSU outside the rack (not part of this build)
    3.1a PSU model? (or "standard size")
    3.1b Hold the power brick too? yes (-> size or model) / no
(Where power inlet and power button sit is decided in round 5 - panel.)

## Round 4 - airflow
Airflow is always front-back; vents in front and rear face always (rule M3) - not asked.
4.2 Fans in the mount? none / yes -> 4.2a
    4.2a Size and count? Example: 2 x 80 mm  -> where: front / rear

## Round 5 - panel
5.1 Which elements must be reachable from outside? Offer the list, user ticks
    (pre-tick what the description and earlier answers mention):
    USB, HDMI, DisplayPort, RJ45, audio, power inlet, power button,
    expansion card brackets (if 2.2 has cards), other: ...
5.2 For EVERY ticked element: front / rear / both?
    Example: USB front + rear, HDMI front, RJ45 rear, power inlet rear, power button front

The panel only places the elements. How they are connected (cables, extensions,
routing) is NOT part of the task - never ask about it.

Element types - fixed (rule M5), no questions about opening sizes:
- USB, HDMI, DisplayPort, RJ45, audio, other data connectors -> keystone module
- Power button -> small momentary panel push button, 12 mm
- Power inlet -> the default panel-mount connector for the chosen power supply
  (found by web search, e.g. IEC 60320 C14 inlet for an ATX/SFX PSU)
Only if the user names a different element model: use that model's datasheet.

## After round 5
- Stack / fit check (rule M2). Misfit -> ONE extra round with only the misfit questions.
- Anything outside these questions -> out of scope, say so.
