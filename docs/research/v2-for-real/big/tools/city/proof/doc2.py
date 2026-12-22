_ROOT=next(str(p) for p in __import__('pathlib').Path(__file__).resolve().parents if (p/'.city-root').exists())  # the folder of the city tools, wherever it is
_REPO=next((str(p) for p in __import__('pathlib').Path(_ROOT,'x').parents if (p/'.git').exists()),_ROOT)  # the checkout it is in
F=(_REPO+'/docs/research/v2-for-real/big/city/SKELETON.md')
s=open(F).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r("""| Prow, rail, roads,   |        | not proved       | not run             |
| landings, dam        |        |                  |                     |
""","""| Street at 0 m        |    482 | stands, 0 broke  | not run             |
| Dam, stand-in homes  |  1,309 | 41 broke         | not run             |
| Prow and tongue      |  3,121 | **fails**, 61    | not run             |
| Railway, legs and    |  3,935 | **fails**, 220,  | not run             |
| main tower           |        | the whole track  |                     |
| Roads, landings      |        | not proved       | not run             |
""")
r("""**The whole city has never been tested in one piece.** The Red Door block's fall,
the tongue at the start and the band round 0 m are also untested.""","""**The start does not stand yet.** The tongue and its two struts fall in the prow
test. The hall's beams on the ground floor go first, then the struts, at 261%
and 393%. **All eleven lengths of the railway fall too.**

**The whole city has never been tested in one piece.** The road and landing runs
gave no usable result.""")
r("""4. **Red Door's lengthwise fall.** Test the block with neighbours 4 m off both
   ends, using `teststand.py` with `--blast 173,-56,39,8`. If one is hit, widen
   only that side's gap, and tell the under city's designer the number.""","""4. **The start and the railway.** In the prow, strengthen the hall's lowest
   beams (`prow.0.bx...`) and the tongue's struts. For the railway, look first
   at the leaning legs on the main tower's rim (`line.rakerW-1`, 388%) and the
   beams between the legs at E1 and W1.
5. **Red Door's lengthwise fall: tried, no answer yet.** The block was blasted
   with the stand-in houses round it. Those houses fall without any blast (253
   of 661 blocks), so the run shows nothing about the gap. Use the real homes
   from `under.py`, 4 m off both ends. First make them stand with no blast. Then
   run `teststand.py "Red Door block,<neighbours>" --blast 173,-55,39,5`. If one
   is hit, widen only that side's gap, and tell the under city's designer.""")
r("5. **Join the halves.**","6. **Join the halves.**"); r("6. Add the mission places","7. Add the mission places"); r("7. Final pictures.","8. Final pictures.")
open(F,'w').write(s); print([l for l in s.split('\n') if l.startswith('|') and len(l)>80], [l for l in s.split('\n') if len(l)>82][:5])
