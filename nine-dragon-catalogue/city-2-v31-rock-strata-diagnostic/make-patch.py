import pathlib,sys,difflib
p=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2]);src=p/'pages/city/look.ts';s=src.read_text();n=s
where="export function cityWalls(palette:"
assert n.count(where)==1
n=n.replace(where,"""/** Optional art review only: opaque distant native rock, not whole-city lighting. */
export const farRockRelief = (search: string): number => {
  const mode = new URLSearchParams(search).get('v31RockRelief');
  return mode === 'moderate' ? .5 : mode === 'strong' ? 1 : 0;
};
"""+where)
old="const hewn = face.mul(lip.mul(0.5).sub(under.mul(0.4)).sub(crack.mul(0.45)).mul(close).add(1)).mul(mix(float(1), fine.a.mul(0.6).add(0.7), by)) as unknown as V, built = mix(hewn.mul(cut.mul(0.6).oneMinus()).mul(gloom.oneMinus()).mul(brow.mul(0.7).add(1)), vec3(0.2, 0.185, 0.16).mul(grit.a.mul(0.5).add(0.75)), masonry) as unknown as V;"
assert n.count(old)==1
new=old.replace(", built =",", stockBuilt =")+"""
  const rockStrength = farRockRelief(typeof location === 'undefined' ? '' : location.search);
  // No changes to apertures, ledges, lamp pools, emission, geometry, grass or near shading.
  // World-space fault rhythm only; fade macro strata when unresolved.
  let built = stockBuilt;
  if (rockStrength) {
    const course = p.y.mul(.042).add(along.mul(.031).sin().mul(.44)).add(along.mul(.089).add(p.y.mul(.011)).sin().mul(.16)) as unknown as F;
    const f = fract(course), footprint = fwidth(course) as unknown as F;
    const resolve = smoothstep(.18, .45, footprint).oneMinus();
    const shelf0 = smoothstep(.58, .73, f).mul(smoothstep(.82, .76, f));
    const seam0 = smoothstep(.75, .84, f).mul(smoothstep(1, .91, f));
    const weight = smoothstep(90, 180, p.sub(cameraPosition as unknown as V).length())
      .mul(resolve).mul(rockStrength).mul(steep);
    const relief = shelf0.mul(.32).sub(seam0.mul(.38));
    const safe = holes.equal(0).and(along0.equal(0)).and(moss.equal(0));
    built = stockBuilt.mul(select(safe, weight.mul(relief).add(1), float(1))) as unknown as V;
  }
"""
n=n.replace(old,new)
target=out/'pages/city/look.ts';target.parent.mkdir(parents=True,exist_ok=True);target.write_text(n)
patch=''.join(difflib.unified_diff(s.splitlines(keepends=True),n.splitlines(keepends=True),fromfile='a/pages/city/look.ts',tofile='b/pages/city/look.ts'))
(out.parent/'publish/v31-far-rock-relief.patch').write_text(patch)
