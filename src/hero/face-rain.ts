import { If } from 'three/tsl';
import { Fn, dot, fract, fwidth, max, positionGeometry, sin, smoothstep, vec2, vec3 } from '../look/tsl';

type N = any;

/** A drop gathers, slips 5–16 mm, then leaves a film along the track. All
 * distances are measured on the unposed head, so the beads ride the skin. */
export function faceRain(water: N, face: N, brim: N, up: N) {
  const mm = vec2(positionGeometry.x.add(positionGeometry.z.mul(.16)), positionGeometry.y).mul(1000);
  const pixel = fwidth(mm);
  const scale = smoothstep(1.95, .61, max(pixel.x, pixel.y));
  const open = smoothstep(-.56, .34, up).mul(brim).mul(face);
  const wet = water.y.mul(open);
  const drops = Fn(() => {
    const out = vec3(0).toVar('cheekRain');
    If(wet.greaterThan(.03), () => {
      const col = mm.x.mul(.1);
      const sheet = vec2(col, mm.y.div(24).add(col.floor().mul(.413)));
      const cell = sheet.floor(), at = sheet.fract();
      const id = dot(cell, vec2(17.93, 5.179));
      const salt = fract(sin(vec3(id).add(vec3(0, 14.64, 7.23))).mul(4375.87));
      const age = fract(water.w.mul(salt.y.mul(.23).add(.17)).add(salt.x));
      const live = smoothstep(.01, .28, age).mul(smoothstep(.99, .79, age));
      const slips = smoothstep(.42, .63, age);
      const start = salt.y.mul(.24).add(.62);
      const run = salt.z.mul(.43).add(.19).mul(slips);
      const y = at.y.sub(start).mul(24), end = y.add(run.mul(24));
      const x = at.x.sub(salt.x.mul(.54).add(.23)).mul(10).add(sin(y.mul(.46).add(id)).mul(.29));
      const r = salt.z.mul(.68).add(.47).mul(live.mul(.48).add(.52));
      const d = x.mul(x).add(end.mul(end).mul(.76)).div(r.mul(r));
      const path = smoothstep(.46, .01, x.mul(x)).mul(smoothstep(.05, .89, end)).mul(smoothstep(.2, -3, y));
      const cap = d.oneMinus().max(0);
      const high = cap.mul(r).mul(.00038).add(path.mul(.00014));
      const lens = smoothstep(1.16, .49, d);
      const film = lens.add(path.mul(.42)).min(1);
      const rim = smoothstep(1.73, 1.03, d).sub(lens);
      out.assign(vec3(high, film, rim).mul(live));
    });
    return out;
  })().mul(wet).mul(scale);
  // The air above the street is brighter than the pavement. Its wide
  // reflection crosses each moving cap. The curved water also gathers
  // light from a narrow band at its foot. Both follow the incident light
  // in the material so an unlit face stays dark.
  function focus(base: N, n: N, v: N, fleck: N): N {
    const reflection = n.y.mul(dot(n, v)).mul(2).sub(v.y);
    const high = smoothstep(.14, .81, reflection);
    const strip = smoothstep(.29, .033, reflection.sub(.48).abs());
    const beads = smoothstep(.45, .73, fleck).mul(wet).mul(scale);
    const catchment = drops.y.add(beads.mul(.37));
    const bright = catchment.mul(strip.mul(.36).add(high.mul(.19)).add(.015));
    const edge = drops.z.mul(.23).add(drops.y.mul(.11));
    return base.mul(edge.oneMinus()).add(vec3(.77, .88, 1).mul(bright));
  }
  return { height: drops.x, film: drops.y, focus };
}
