#!/usr/bin/env python3
"""A reversible stock harbour material experiment, not a new building pack."""
from pathlib import Path
import sys,difflib
pin=Path(sys.argv[1]); out=Path(sys.argv[2])
source=(pin/'src/look/light/harbour.ts').read_text()
target=source
# One explicit browser flag. Default returns the exact existing graph (no GPU cost).
target=target.replace("  const list = blocks(phone).concat(fleet()),", """  const mode = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('v31OffshoreArt');
  const artStrength = mode === 'strong' ? 1 : mode === 'quiet' ? .65 : 0;
  const list = blocks(phone).concat(fleet()),""")
old="  const concrete = wall.mul(grate.mul(.56).oneMinus()).mul(shadow);"
new="""  let artScope: N = null;
  let concrete = wall.mul(grate.mul(.56).oneMinus()).mul(shadow);
  // V3.1 opt-in: reinforce the opaque fabric of the already-seeded outer
  // estates. Never recolour the glass, household emission or pier signal.
  // A coarse front/shaft, transfer/crown hierarchy survives when a pane
  // subtends less than one pixel. Existing quay, ferry, terminal and water
  // paths are not involved; stock glass/light extinction stays intact.
  if (artStrength) {
    const outer = step(abs(plot.w.add(1)), .001).mul(step(-1.5, turn.w)).mul(step(turn.w, .5));
    const eligible = outer.mul(tank.oneMinus()).mul(roof.oneMinus()).mul(smoothstep(20, 48, plot.y));
    artScope = eligible;
    const metresAcross = pixel.x.mul(period), metresUp = pixel.y.mul(3.4);
    const macroAA = smoothstep(24, 7, max(metresAcross, metresUp));
    const podium = smoothstep(5, 17, y).oneMinus().mul(tower);
    const capBand = smoothstep(13, 3, plot.y.sub(y)).mul(tower);
    const tier = mix(20.4, 30.6, office);
    const r = abs(fract(y.div(tier)).sub(.5)).mul(tier);
    const transfer = smoothstep(5, 1.2, r).mul(smoothstep(15, 26, plot.y));
    const shaftField = smoothstep(.29, .07, abs(bay)).mul(shaft);
    const frameField = smoothstep(7, 1.2, margin).mul(office.mul(.45).add(.55));
    const cheekField = smoothstep(.27, .15, abs(abs(bay).sub(.35))).mul(shaft);
    // Signed dark/light structure, not a uniform saturation or air change.
    const hierarchy = cheekField.mul(.38).add(frameField.mul(.19))
      .sub(shaftField.mul(.42)).sub(transfer.mul(.38))
      .sub(podium.mul(.27)).add(capBand.mul(.28));
    concrete = concrete.mul(hierarchy.mul(macroAA).mul(eligible).mul(artStrength).add(1).max(.46));
  }"""
assert target.count(old)==1
target=target.replace(old,new)
# Strong arm further clears only the existing non-glass, non-emissive substrate.
old2="  m.colorNode = mix(air, ferryColour(surface, turn.w, at.w, p, under, lamps), through);"
new2="""  let finalColour: N = mix(air, ferryColour(surface, turn.w, at.w, p, under, lamps), through);
  if (artStrength === 1) {
    // Keep the exact stock extinction of every pane, light and vehicle.
    // Only the opaque substrate's atmospheric contribution is exchanged.
    const opaque = glazing.mul(tank.oneMinus()).oneMinus();
    const extraThrough = exp(dist.div(-4600)).sub(through).mul(artScope);
    const opaqueWall = concrete.mul(belt.mul(.47).oneMinus());
    finalColour = finalColour.add(opaqueWall.sub(air).mul(opaque).mul(extraThrough));
  }
  m.colorNode = finalColour;"""
assert target.count(old2)==1
target=target.replace(old2,new2)
assert target!=source
(out/'src/look/light').mkdir(parents=True,exist_ok=True)
(out/'src/look/light/harbour.ts').write_text(target)
diff=''.join(difflib.unified_diff(source.splitlines(True),target.splitlines(True),fromfile='a/src/look/light/harbour.ts',tofile='b/src/look/light/harbour.ts'))
Path(__file__).with_name('v31-offshore-art.patch').write_text(diff)
