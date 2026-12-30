from pathlib import Path
import sys,difflib
src=Path(sys.argv[1]);pub=Path(sys.argv[2]);s=src.read_text();dst=src.with_name('harbour-roof-filter.ts')
old='export function oppositeBank(sun: N, under: N, lamps: N, phone: boolean, reversed = false, tide: N = float(0), bolt: N = vec4(0))'
new='export function oppositeBankRoofFilter(sun: N, under: N, lamps: N, phone: boolean, reversed = false, tide: N = float(0), bolt: N = vec4(0), selected: readonly number[] = [], strength: N = float(0), diagnostic: N = float(0))'
assert s.count(old)==1;s=s.replace(old,new)
needle="g.setAttribute('iWest', new THREE.InstancedBufferAttribute(westSky, 4, true));";assert s.count(needle)==1
s=s.replace(needle,needle+"""
  // Separate opt-in roof-filter arm. Ordinal used for exact selected source
  // roof reprojection mask; original source instance arrays untouched.
  const selector = new Float32Array(n);
  if (!phone) selected.forEach((i,k)=>{
    if (!Number.isInteger(i)||i<0||i>=n||selector[i]!==0||k>=254) throw Error('Stale or duplicate roof lot');
    const b=list[i]!;
    if ((b.velocity??0)!==0||![-1,0].includes(b.part??0)||b.pier<-1||b.base>=.01||b.high<10) throw Error('Not an existing ground static roof owner');
    selector[i]=k+1;
  });
  g.setAttribute('iMacro',new THREE.InstancedBufferAttribute(selector,1));
  const roofOwner = attribute('iMacro','float').toVarying('harbourRoofOrdinal');
""")
needle='  const plate = painted.mul(.20).add(.22).sub(step(.935, painted).mul(.17)).sub(runs.mul(.09));';assert s.count(needle)==1
s=s.replace(needle,"""  const stockPlate = painted.mul(.20).add(.22).sub(step(.935, painted).mul(.17)).sub(runs.mul(.09));
  // Local roof derivatives, not the façade UV (constant on roof tops).
  // Stock 2.1m stripe pulse mean=2*(.06 + (.11-.06)/2)=.17.
  // Stock 4m tile hash contribution mean=.20*.5+.22-.17*(1-.935)=.30895.
  // Keep the original sampled phase when resolved; average in linear
  // roof reflectance when the pixel covers more than a stripe/tile.
  const stripeFootprint = fwidth(p.z.div(2.1));
  const tileFootprint = length(fwidth(p.xz.div(4)));
  const stripeResolve = smoothstep(1.25,.32,stripeFootprint);
  const tileResolve = smoothstep(1.45,.35,tileFootprint);
  const hashPlate = painted.mul(.20).add(.22).sub(step(.935,painted).mul(.17));
  const filteredPlate = mix(.30895,hashPlate,tileResolve).sub(mix(.17,runs,stripeResolve).mul(.09));
  const targetRoof = step(.5,roofOwner).mul(roof);
  const plate = mix(stockPlate,filteredPlate,clamp(strength,0,1).mul(targetRoof));""")
needle="  m.colorNode = mix(air, litBank, through);";assert s.count(needle)==1
s=s.replace(needle,"""  // Diagnostic red ordinal encodes target owner, green exact roof mask.
  // Normal color output remains the real stock shader when strength=0.
  m.colorNode = mix(mix(air, litBank, through), vec3(roofOwner.div(255).mul(targetRoof),targetRoof,0),clamp(diagnostic,0,1));""")
dst.write_text(s);(pub/'harbour-roof-filter.ts').write_text(s);(pub/'roof-only.diff').write_text(''.join(difflib.unified_diff(src.read_text().splitlines(True),s.splitlines(True),fromfile='source/harbour.ts',tofile='candidate/harbour-roof-filter.ts')))
