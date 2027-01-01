from pathlib import Path
import sys,difflib
stock=Path(sys.argv[1]);macro=Path(sys.argv[2]);out=Path(sys.argv[3]);src=macro.read_text()
src=src.replace('function oppositeBankMacro(','function oppositeBankCombined(')
old='strength: N = float(0), diagnostic: N = float(0))'
new='strength: N = float(0), diagnostic: N = float(0), roofStrength: N = float(0), approvedPhoneSelection = false)'
assert src.count(old)==1;src=src.replace(old,new)
src=src.replace('if (!phone) for (const i of selected)', 'if (!phone || approvedPhoneSelection) for (const i of selected)')
needle='  const plate = painted.mul(.20).add(.22).sub(step(.935, painted).mul(.17)).sub(runs.mul(.09));';assert src.count(needle)==1
src=src.replace(needle,"""  const stockPlate = painted.mul(.20).add(.22).sub(step(.935, painted).mul(.17)).sub(runs.mul(.09));
  // Merge independent verified H17 roof-local footprint filter in this
  // same original instanced draw. Existing p.xz hash/stripe means only.
  const stripeFootprint = fwidth(p.z.div(2.1));
  const tileFootprint = length(fwidth(p.xz.div(4)));
  const stripeResolve = smoothstep(1.25,.32,stripeFootprint);
  const tileResolve = smoothstep(1.45,.35,tileFootprint);
  const hashPlate = painted.mul(.20).add(.22).sub(step(.935,painted).mul(.17));
  const filteredPlate = mix(.30895,hashPlate,tileResolve).sub(mix(.17,runs,stripeResolve).mul(.09));
  const plate = mix(stockPlate,filteredPlate,clamp(roofStrength,0,1).mul(macroSelection).mul(roof));""")
src=src.replace('vec3(macroSelection), clamp(diagnostic,0,1)','vec3(macroSelection.mul(mix(1,roof,step(1.5,diagnostic)))), clamp(diagnostic,0,1)')
(stock.with_name('harbour-combined.ts')).write_text(src);(out/'harbour-combined.ts').write_text(src)
(out/'combined-only.diff').write_text(''.join(difflib.unified_diff(stock.read_text().splitlines(True),src.splitlines(True),fromfile='source/harbour.ts',tofile='candidate/harbour-combined.ts')))
