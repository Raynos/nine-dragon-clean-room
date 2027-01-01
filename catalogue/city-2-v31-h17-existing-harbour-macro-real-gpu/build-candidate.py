from pathlib import Path
import sys,difflib
src=Path(sys.argv[1]);dst=src.with_name('harbour-macro.ts');pub=Path(sys.argv[2]);s=src.read_text()
# The stock source remains byte-for-byte pristine. All edits are confined to
# an isolated candidate twin: one new optional instanced attribute and a
# macro coating stage on existing materials AFTER source pane identities.
old='export function oppositeBank(sun: N, under: N, lamps: N, phone: boolean, reversed = false, tide: N = float(0), bolt: N = vec4(0))'
new='export function oppositeBankMacro(sun: N, under: N, lamps: N, phone: boolean, reversed = false, tide: N = float(0), bolt: N = vec4(0), selected: readonly number[] = [], strength: N = float(0), diagnostic: N = float(0))'
assert s.count(old)==1;s=s.replace(old,new)
needle="g.setAttribute('iWest', new THREE.InstancedBufferAttribute(westSky, 4, true));"
assert s.count(needle)==1
s=s.replace(needle,needle+"""
  // Opt-in only, exact source owner indices rejoined before use by caller.
  // Source lot bytes, ordering and eight native triangles remain untouched.
  const selector = new Float32Array(n);
  if (!phone) for (const i of selected) {
    if (!Number.isInteger(i) || i < 0 || i >= n) throw Error('Stale opposite-bank owner index');
    const b = list[i]!;
    if ((b.velocity ?? 0) !== 0 || (b.part ?? 0) > 0 || b.pier < -1 || b.base >= .01 || b.high < 10) throw Error('Not an existing ground-static owner');
    selector[i] = 1;
  }
  g.setAttribute('iMacro',new THREE.InstancedBufferAttribute(selector,1));
  const macroSelection = attribute('iMacro','float').toVarying('harbourMacroSelection');
""")
needle="  const quay = promenade(mix(body.add(window.mul(crown.mul(.92).oneMinus())), top, roof), plot, actual, at.y, under, lamps);"
assert s.count(needle)==1
s=s.replace(needle,"""  // H17 macro architectural hierarchy: material-only, never shifts source
  // pane/grid/occupancy/lighting/geometry, never enlarges micro windows.
  // Existing service shafts and walls read differently across 4–6 floor
  // zones; broad podium/crown finishes preserve the family seed.
  const gate = clamp(strength,0,1).mul(macroSelection).mul(daylight);
  const floorsPerBand = mix(mix(4,6,step(.48,kind)),5,office);
  const zoneHeight = floorsPerBand.mul(3.4);
  const macroY = y.div(zoneHeight);
  const macroYpx = fwidth(macroY);
  const macroFadeY = smoothstep(.9,.30,macroYpx);
  const deckDist = abs(fract(macroY).sub(.5));
  const edgeBand = smoothstep(.5,.32,deckDist).oneMinus().mul(macroFadeY);
  const edgeLight = smoothstep(.09,.01,abs(deckDist.sub(.30))).mul(macroFadeY);
  const zoneTint = mix(vec3(1.11,1.065,.94),vec3(.91,1.055,1.14),step(.50,kind));
  const baseH = min(20,plot.y.mul(.20)), topH = min(25,plot.y.mul(.15));
  const softY = max(2, fwidth(y).mul(.72));
  const baseFinish = smoothstep(baseH.add(softY),baseH.sub(softY),y);
  const crownFinish = smoothstep(plot.y.sub(topH).sub(softY),plot.y.sub(topH).add(softY),y);
  const wholeFinish = max(baseFinish,crownFinish);
  // Wide structural bay cheeks; no geometry is displaced. The fwidth
  // fade is keyed to the existing source bay pitch before the branch.
  const macroXpx = fwidth(x.div(max(1,pitch)));
  const macroFadeX = smoothstep(.96,.24,macroXpx);
  const pierFinish = smoothstep(.31,.45,abs(bay)).mul(macroFadeX).mul(mix(.76,1,office)).mul(core.oneMinus());
  const insetFinish = smoothstep(.18,.03,abs(bay)).mul(macroFadeX).mul(core.oneMinus());
  // Retain the underlying source glass/masonry mix; modify broad reflectance
  // only, and add original window/terminal/ferry emissions untouched below.
  const frameTone = edgeBand.mul(.32).add(insetFinish.mul(.16)).add(wholeFinish.mul(.24)).oneMinus()
    .mul(edgeLight.mul(.17).add(pierFinish.mul(.17)).add(1));
  const facadeMacro = body.mul(zoneTint).mul(frameTone);
  // Roof treatment uses the actual original top plane; broad membrane and
  // weathered parapet bands, never a fabricated roof cap or new building.
  const roofWidth = min(plot.x,plot.z);
  const roofBand = min(6,roofWidth.mul(.16));
  const rimPx = max(.9, length(fwidth(p.xz)));
  const rimBand = smoothstep(roofBand.add(rimPx),roofBand.sub(rimPx),rim);
  const membrane = smoothstep(.18,.38,abs(fract(p.x.div(max(8,plot.x.mul(.62)))).sub(.5)));
  const membraneFade = smoothstep(.95,.24,fwidth(p.x.div(max(8,plot.x.mul(.62)))));
  const roofTone = rimBand.mul(.20).add(membrane.mul(membraneFade).mul(.08)).add(.83);
  const roofMacro = top.mul(mix(vec3(1.12,1.02,.89),vec3(.94,1.02,1.13),step(.5,kind))).mul(roofTone);
  const facade = mix(body,facadeMacro,gate);
  const roofFinish = mix(top,roofMacro,gate);
  const quay = promenade(mix(facade.add(window.mul(crown.mul(.92).oneMinus())), roofFinish, roof), plot, actual, at.y, under, lamps);""")
needle="  m.colorNode = mix(air, litBank, through);";assert s.count(needle)==1
s=s.replace(needle,"  m.colorNode = mix(mix(air, litBank, through), vec3(macroSelection), clamp(diagnostic,0,1));")
dst.write_text(s)
(pub/'harbour-macro.ts').write_text(s)
(pub/'macro-only.diff').write_text(''.join(difflib.unified_diff(src.read_text().splitlines(True),s.splitlines(True),fromfile='source/harbour.ts',tofile='candidate/harbour-macro.ts')))
