"""doc.py : bring SKELETON.md up to version 3. Run once."""
_ROOT=next(str(p) for p in __import__('pathlib').Path(__file__).resolve().parents if (p/'.city-root').exists())  # the folder of the city tools, wherever it is
_REPO=next((str(p) for p in __import__('pathlib').Path(_ROOT,'x').parents if (p/'.git').exists()),_ROOT)  # the checkout it is in
import re
F=(_REPO+'/docs/research/v2-for-real/big/city/SKELETON.md')
s=open(F).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r("| Valley floor           | -186         | gorge 140 wide, arms 145, bowl 230  |","| Valley floor           | -186         | gorge 152 wide, arms 145, bowl 230  |")
r("| Main      | 2, 4        |     50 | -186 to -21  | 8, from -150 to -24  |","| Main      | 2, 4        |     50 | -186 to -36  | 7, from -150 to -39  |")
r("  -246 to the sky. Only the train crosses it, 49 m above the rim.","  -246 to the sky. Only the train crosses it, 64 m above the rim.")
r("  runs through the New Tower's ground floor, so keep that open to +7.","""  runs through the New Tower's ground floor, so keep that open to +5.
- **The New Tower must be light:** a steel frame of 3 kN per cubic metre, on
  short walls up to +5 and a solid ring beam from +5 to +9.5. A concrete New
  Tower fails at twice its load.
- **Homes in the towers** hang between the inside walls. They must not press on
  the street slab or touch the ring beams above them.""")
r("| Cross street       |    -24 | west wall, main tower's rim, east wall    |","| Cross street       |    -39 | west wall, main tower's rim, east wall    |")
r("| Great arch         |  +87.8 | wall to wall at z -61, 20 wide            |","| Great arch         |  +87.8 | wall to wall at z -61, 20 wide, on two    |\n|                    |        | trussed steel ribs                        |")
r("main tower to the spur: -24, -72, -130    |","main tower to the spur: -39, -72, -130    |")
r("| Cross street, W | -139, -22     |    -24 |","| Cross street, W | -139, -21     |    -39 |")
r("| Cross street, E | 138, -22      |    -24 |","| Cross street, E | 138, -22      |    -39 |")
r("| Low street, W   | -114, -8      |","| Low street, W   | -115, -8      |")
r("| Main tower, W   | -68, -53      |","| Main tower, W   | -75, -59      |")
r("| Main tower, W   | -75, -59      |   -110 |","| Main tower, W   | -81, -64      |   -110 |")
r("| Gauge, W        | -60, -148     |   -137 |","| Gauge, W        | -72, -150     |   -136 |")
r("| Gauge, W        | -60, -132     |    -92 |","| Gauge, W        | -72, -131     |    -91 |")
r("| Gauge, W        | -66, -167     |    -44 |","| Gauge, W        | -78, -173     |    -44 |")
r("| Drum, W         | 55, 160       |    -28 | Sparrow Town  |","| Drum, W         | 55, 160       |    -28 | Sparrow Town  |\n| High bridge, W  | -121, -156    |    +70 | Hanging Vill. |")
r("| Stairs, W gorge    | -70, -186 |","| Stairs, W gorge    | -82, -186 |"); r("| Stairs, W bowl     | -87, -30  |","| Stairs, W bowl     | -91, -30  |")
r("| Main tower's lift  | 2, 4      | -150             | -24              |","| Main tower's lift  | 2, 4      | -150             | -39              |")
r("## Where the two halves meet","""## The start

The start is a stone tongue off the spur's tip, from z 83 to 74. It steps down
0.2 m five times and narrows from 5.5 m to 2.1 m. There is no rail on its west
side, only a slack rope at shin height across the point. The player stands at
-9.1, 0, 75.6, two metres back, and looks 22 degrees down. From there they see
the fall, four rings of the main tower, the train over its mouth, the arch, the
four towers and the New Tower to floor 40 and above.

## Where the two halves meet""")
r("""| Red Door block, level 6      | x 173, z 39, 24 by 14, from -58 to -8,     |
|                              | clear all round                            |""","""| Red Door block, level 6      | x 173, z 39, 24 by 14, from -58 to -8.     |
|                              | Homes may stand 4 m from its two ends.     |
|                              | Front and back stay clear for 12 m         |
| Legs of the great arch       | x -124 to -98 and 88 to 110, z -73 to -49, |
|                              | from the shelf up to 0 m                   |""")
i=s.index("## What is proved"); s=s[:i]+open((_ROOT+'/city/proof/stands.txt')).read()
open(F,'w').write(s); print([l for l in s.split('\n') if l.startswith('|') and len(l)>80])
