// Wet paving (bible 4.6): stone slabs laid in courses, each slab tilted a hair so
// it breaks the reflection its own way, puddles lying in the low places, rain
// rings in the puddles. The reflection is real: a planar mirror pass of the scene,
// read through each slab's normal and smeared down the screen by roughness, which
// is what draws a neon sign into a long streak on a wet street.
import * as THREE from 'three/webgpu';
import { fwidth, log2, mod, uniform, screenCoordinate,
  positionWorld, cameraPosition, cameraViewMatrix, texture, vec2, vec3, vec4, float, floor, fract, abs, step, smoothstep, mix,
  min, max, dot, normalize, hash, sin, clamp, length, reflector, pow, normalView, transformNormalToView,
} from './tsl';
import type { LookCtx } from './surface';
import type { Footprints } from './footprints';
import { PavingWater, ripples } from './runoff';
import { weathering } from './weathering';

type N = any;

export interface WetGround {
  material: THREE.MeshStandardNodeMaterial;
  /** where the floor is steel chequer plate, not paving: x0, z0, x1, z1 (a uniform; set .value) */
  plate: any;
  /** add to the scene; its y is the mirror plane */
  target: THREE.Object3D;
  water: PavingWater;
  reflection: N;
}

/** Rings from rain drops, as a normal offset (x, z). One drop per cell, each on its own clock. */
export function rainRings(p: N, time: N, cell: number, rate: number, salt: number): N {
  const g = p.div(cell);
  const id = floor(g);
  const h = hash(id.x.add(id.y.mul(113.0)).add(salt));
  const h2 = hash(id.x.mul(57.0).add(id.y).add(salt + 31));
  const ph = fract(time.mul(rate).add(h.mul(7.0)));
  const c = vec2(h2.mul(0.5).add(0.25), fract(h2.mul(13.7)).mul(0.5).add(0.25));
  const d = fract(g).sub(c).mul(cell);
  const r = length(d);
  const R = ph.mul(cell * 0.42);
  const w = r.sub(R);
  const ring = sin(w.mul(70)).mul(smoothstep(0.045, 0.0, abs(w))).mul(float(1).sub(ph)).mul(float(1).sub(ph));
  return d.div(r.add(1e-4)).mul(ring);
}

export function makeWetGround(ctx: LookCtx, y = 0, contacts?: Footprints): WetGround {
  const mat = new THREE.MeshStandardNodeMaterial();
  const plate = uniform(new THREE.Vector4(1e6, 1e6, 1e6, 1e6));
  const P = positionWorld;
  const p = P.xz;
  const nA = texture(ctx.noise, p.mul(0.031));
  const nB = texture(ctx.noise, p.mul(0.23));
  const nC = texture(ctx.noise, p.mul(2.3));
  const byOpen = !!ctx.day.field;
  // Raked aggregate in the day's close paving. Rotate the high-frequency
  // sample against the courses so separate materials don't share a pattern.
  const grit = byOpen ? texture(weathering(), vec2(p.x.add(p.y.mul(0.56)), p.y.sub(p.x.mul(0.56))).mul(0.97).add(nA.rg.mul(0.19))) :
    texture(ctx.noise, vec2(p.x.add(p.y.mul(0.56)), p.y.sub(p.x.mul(0.56))).mul(6.83));
  const contact = contacts ? texture(contacts.map, p.sub(uniform(contacts.origin)).mul(uniform(contacts.scale))).r : float(0);

  // slabs: 0.9 x 0.6 m in running bond
  const sp = byOpen ? p.add(nC.rg.sub(0.5).mul(0.009)).add(grit.ra.sub(0.5).mul(0.005)) : p;
  const sg = sp.mul(vec2(1 / 0.9, 1 / 0.6));
  const row = floor(sg.y);
  const sx = sg.x.add(row.mul(0.5)).add(hash(row.add(77)).mul(0.3));
  const cid = floor(sx).add(row.mul(131.0));
  const sh = hash(cid.add(11)), sh2 = hash(cid.add(23)), sh3 = hash(cid.add(37));
  const jx = min(fract(sx), fract(sx).oneMinus()).mul(0.9);
  const jy = min(fract(sg.y), fract(sg.y).oneMinus()).mul(0.6);
  const distance = min(jx, jy);
  const jd = byOpen ? distance.sub(smoothstep(0.58, 0.92, nC.a).mul(grit.r).mul(0.021)) : distance;
  const joint = float(1).sub(smoothstep(byOpen ? 0.003 : 0.004, byOpen ? 0.013 : 0.016, jd));
  const lip = float(1).sub(smoothstep(0.008, 0.032, jd));
  // a few slabs cracked or replaced
  const cracked = step(0.9, sh3);
  const line = fract(sx).sub(0.5).add(fract(sg.y).sub(0.5).mul(sh.sub(0.5).mul(1.6))).mul(0.6);
  const fault = byOpen ? line.add(nC.g.sub(0.5).mul(0.084)).add(grit.r.sub(0.5).mul(0.021)) : line;
  const crack = cracked.mul(float(1).sub(smoothstep(0.0, byOpen ? 0.005 : 0.012, abs(fault))));

  // where water lies: in the joints and in a few dips, nowhere else
  const low = nA.g.mul(0.62).add(nB.r.mul(0.3)).add(nA.r.mul(0.2));
  // (by day, after the shower: more of it stands in water than under the night's steady rain, which runs off)
  // (by openness the stone is the day's wherever it lies: half dry, dark, water only in its dips)
  const dayG: N = byOpen ? ctx.day.k : ctx.day.at(P);
  const water = new PavingWater();
  const disturbance = byOpen && ctx.showers ? ripples(P, nC.r, water) : null;
  const depressions = byOpen ? smoothstep(0.58, 0.67, low.add(nC.r.sub(0.5).mul(0.15)).add(sh2.sub(0.5).mul(0.09))) : smoothstep(mix(float(0.6), float(0.5), dayG), mix(float(0.66), float(0.57), dayG), low);
  const dip = disturbance ? max(depressions.mul(disturbance.w.oneMinus()),disturbance.z) : depressions;
  const inJoint = float(1).sub(smoothstep(0.006, 0.03, jd)).mul(byOpen ? 0.55 : 1);
  // the gangway: steel chequer plate, in sheets 1.2 by 2.4 m
  const inPlate = step(plate.x, p.x).mul(step(p.x, plate.z)).mul(step(plate.y, p.y)).mul(step(p.y, plate.w));
  const pu = p.mul(11.0);
  const pc = floor(pu), pf = fract(pu).sub(0.5);
  const par = mod(pc.x.add(pc.y), 2);
  const la = mix(pf.x.add(pf.y), pf.x.sub(pf.y), par), lb = mix(pf.x.sub(pf.y), pf.x.add(pf.y), par);
  const lozFade = float(1).sub(smoothstep(0.3, 0.9, fwidth(pu.x).add(fwidth(pu.y))));
  const loz = step(abs(la).mul(1.15).add(abs(lb).mul(4.2)), 0.5).mul(lozFade);
  const seamD = min(abs(fract(p.x.div(1.2)).sub(0.5)).mul(1.2), abs(fract(p.y.div(2.4)).sub(0.5)).mul(2.4));
  const seam = float(1).sub(smoothstep(0.004, 0.014, seamD));
  const plateRust = smoothstep(0.5, 0.75, nB.r.mul(0.6).add(nA.g.mul(0.3)).add(float(1).sub(smoothstep(0.0, 0.12, seamD)).mul(0.35)));
  const pud = mix(max(dip, inJoint.mul(0.85)), dip.mul(0.5), inPlate).mul(ctx.wet);
  // at night it rains and all of it is wet; by day the shower has passed: water in the dips, damp round them, dry stone between
  // (by openness: dry stone, and damp only in a wide ring round each pool)
  const moisture = mix(smoothstep(0.3, 0.6, low).mul(0.4).add(0.6), byOpen ? smoothstep(0.31, 0.64, low).mul(0.63).add(0.36) : smoothstep(0.2, 0.46, low).mul(0.65).add(0.35), dayG).mul(ctx.wet);

  const damp = disturbance ? max(moisture.mul(disturbance.w.mul(-.79).add(1)),disturbance.z.mul(ctx.wet)) : moisture;

  // every slab its own stone: you can count them
  // by lamp the slabs differ a great deal, dark and wet; in the sun they are one warm pale stone, a slab a shade from the next
  // (the day's colours are written under the lift the whole floor takes at the end)
  const lamplit = mix(vec3(0.07, 0.07, 0.072), vec3(0.2, 0.19, 0.18), sh.mul(sh)).mul(nB.g.mul(0.3).add(0.85)).mul(nC.r.mul(0.25).add(0.87));
  const sunlit = mix(vec3(0.086, 0.09, 0.096), vec3(0.132, 0.138, 0.146), sh).mul(nB.g.mul(0.2).add(0.9));
  const stone = mix(lamplit, sunlit, dayG);
  let alb: N = mix(stone, mix(vec3(0.02, 0.02, 0.02), vec3(0.03, 0.028, 0.026), dayG), max(joint, crack));
  if (byOpen) {
    // Grain, chippings and light caught by the lip surrounding each bed.
    const tone = nB.b.mul(0.16).add(nC.r.mul(0.26)).add(grit.r.mul(0.46)).add(0.57).sub(grit.b.mul(0.42));
    const worn = lip.mul(float(1).sub(joint)).mul(nC.b).mul(0.58).add(1);
    alb = alb.mul(tone).mul(worn).mul(sh3.mul(0.36).add(0.88));
  }
  const steel = mix(mix(vec3(0.055, 0.058, 0.062), vec3(0.2, 0.2, 0.2), loz), vec3(0.16, 0.07, 0.03).mul(nC.r.add(0.5)), plateRust.mul(float(1).sub(loz.mul(0.6)))).mul(float(1).sub(seam.mul(0.8)));
  const edge = min(min(p.x.sub(plate.x), plate.z.sub(p.x)), min(p.y.sub(plate.y), plate.w.sub(p.y)));
  const trim = float(1).sub(smoothstep(0.035, 0.05, abs(edge.sub(0.02)))).mul(step(-0.06, edge));
  const lap = smoothstep(0.0, 0.5, edge.add(nB.r.sub(0.5).mul(0.5)));
  alb = mix(alb, steel, inPlate.mul(lap));
  alb = mix(alb, vec3(0.03, 0.032, 0.035), trim);
  // (under a deck or an arcade the shower did not reach the stone: by day it is drier there, and so paler)
  const roofed = float(1).sub(ctx.day.openAt(P, vec3(0, 1, 0))).mul(dayG);
  alb = alb.mul(mix(float(1), mix(float(0.55), float(byOpen ? 0.62 : 0.46), dayG), damp.mul(mix(float(1), float(0.15), roofed)))).mul(mix(float(1), float(0.6), dip));

  if (disturbance) alb = alb.mul(disturbance.z.mul(-.41).add(1));

  // normal in world x, z: each slab lies at its own small tilt, so each throws the mirror its own way;
  // nothing swirls. Fine grain only close to; rings where water stands.
  const tilt = vec2(sh.sub(0.5), sh2.sub(0.5)).mul(0.045);
  const gFade = float(1).sub(smoothstep(0.02, 0.09, fwidth(p.x).add(fwidth(p.y))));
  const grain = vec2(nC.r.sub(0.5), nC.g.sub(0.5)).mul(byOpen ? 0.062 : 0.03).mul(gFade);
  // Water stays in hollows after a shower. Only an exposed pool is disturbed.
  const falling = ctx.showers ? ctx.showers.amount.mul(step(ctx.showers.staticTop(p), P.y.add(.08))) : ctx.wet;
  const rings = rainRings(p, ctx.time, 0.42, 1.25, 3).add(rainRings(p.add(vec2(0.19, 0.31)), ctx.time, 0.67, 0.9, 91)).mul(falling);
  const lozN = vec2(la, la.mul(mix(float(1), float(-1), par))).mul(loz).mul(0.25);
  const dry2: N = mix(tilt.add(grain), lozN.add(grain.mul(0.5)), inPlate);
  let nxz = mix(dry2, rings.mul(0.14), dip).add(rings.mul(0.025));
  if (byOpen) {
    const toward = step(jx, jy), slope = vec2(fract(sx).sub(0.5).mul(toward), fract(sg.y).sub(0.5).mul(toward.oneMinus()));
    const chip = lip.mul(joint.oneMinus()).mul(0.29).mul(gFade);
    const gritN = grit.ra.sub(0.5).mul(0.087).mul(gFade);
    nxz = nxz.add(slope.mul(chip).add(gritN).mul(pud.mul(-0.87).add(1)));
  }
  if (disturbance) nxz = nxz.add(disturbance.xy.mul(pud).mul(gFade));
  const Nw = normalize(vec3(nxz.x, 1, nxz.y));

  // (by openness the dry stone is matt: the low sun must not glare white off the whole street)
  const roughStone = mix(float(byOpen ? 0.65 : 0.34), float(byOpen ? 0.13 : 0.12), damp).add(nC.a.mul(0.06)).add(sh2.mul(0.14));
  const roughPlate = mix(float(0.42), float(0.2), loz).add(plateRust.mul(0.3));
  const rough = mix(mix(roughStone, roughPlate, inPlate), float(byOpen ? 0.052 : 0.02), pud);

  // the mirror
  const reflection: N = reflector({ resolutionScale: ctx.tier.reflScale, generateMipmaps: true, bounces: false });
  reflection.target.rotateX(-Math.PI / 2);
  reflection.target.position.y = y;
  // a tilted normal moves the mirrored ray by twice its angle: shift the read in view axes
  const nv = cameraViewMatrix.mul(vec4(nxz.x, 0, nxz.y, 0)).xy;
  const V = normalize(cameraPosition.sub(P));
  const nDotV = clamp(dot(Nw, V), 0.001, 1);
  const baseUV = reflection.uvNode.add(vec2(nv.x, nv.y.negate()).mul(1.1));
  // rough stone drags the mirror into long streaks down the screen; standing water keeps it sharp
  const smear = rough.mul(byOpen ? 0.49 : 1.05).add(0.006).mul(float(1).sub(nDotV));
  const phone = ctx.tier.name === 'phone';
  const taps = phone ? [-1.0, -0.4, 0.15, 0.75] : [-1.0, -0.66, -0.33, 0.0, 0.33, 0.66, 1.0];
  const wts = phone ? [0.2, 0.3, 0.3, 0.2] : [0.07, 0.13, 0.19, 0.22, 0.19, 0.13, 0.07];
  const jit = fract(float(52.9829189).mul(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))))).sub(0.5).mul(phone ? 0.2 : 0.12);
  const lod = max(rough.mul(3.2), log2(smear.mul(phone ? 40 : 55).add(1)));
  let refl: N = vec3(0);
  const src = reflection as N;
  taps.forEach((tp, i) => {
    const uvi = baseUV.add(vec2(0, smear.mul(jit.add(tp))));
    // sample() keeps the clone pointed at the live mirror target; a bare clone reads the empty default
    refl = refl.add(src.sample(uvi).level(lod).rgb.mul(wts[i]));
  });
  const F = float(0.04).add(float(0.96).mul(pow(float(1).sub(nDotV), 4)));
  const gloss = mix(float(0.8), float(1), pud).mul(mix(float(0.35), float(1), ctx.wet)).mul(mix(float(1), byOpen ? mix(damp.mul(0.55).add(0.17), float(1.32), pud) : damp.mul(0.75).add(0.25), dayG));
  // In the last few centimetres of a puddle the reflection blur samples
  // beyond the base of the wall. Stop that strip of bright sky at the kerb.
  const poolEdge = contact.mul(0.96).oneMinus();
  const mirror = refl.clamp(0, 24).mul(F).mul(gloss).mul(poolEdge.mul(poolEdge));

  // stone seen by day is paler than stone seen by lamp
  const open = ctx.day.openAt(P, vec3(0, 1, 0)).mul(contact.mul(0.72).oneMinus());
  alb = alb.mul(contact.mul(0.42).oneMinus());
  mat.colorNode = alb.mul(mix(vec3(1), byOpen ? vec3(1.0, 0.86, 0.7) : vec3(1.8, 1.5, 1.2), dayG)).mul(open.mul(0.3).add(0.7));
  (mat as N).aoNode = open;
  mat.roughnessNode = clamp(rough, 0.03, 1);
  mat.metalnessNode = inPlate.mul(0.55).mul(float(1).sub(plateRust));
  mat.normalNode = transformNormalToView(Nw);
  // the mirror stands in for the environment on this surface
  (mat as N).envNode = vec3(0);
  const dayP = ctx.day.at(P);
  // (by openness the field holds the sun's first bounce, and most of that comes off this very floor: it takes a third)
  const fill = ctx.lamps.fill(P, vec3(0, 1, 0)).mul(byOpen ? 0.82 : 1).mul(ctx.day.lamps(P)).add(ctx.lamps.skyLight(P, vec3(0, 1, 0)).mul(float(1).sub(dayP))).add(ctx.day.streetAt(P, vec3(0, 1, 0)).mul(mix(vec3(1), vec3(1.8, 1.5, 1.2), dayP)).mul(open.mul(-1.0).add(1.6)));
  // warm glints: the sun caught on the worn wet edge of a slab, in flecks, where the sun reaches
  const sunUp = ctx.day.farAt(P, vec3(0, 1, 0), false).mul(dayG).mul(open).mul(ctx.wet);
  // (long soft runs of it, a slab in six, and only where the eye looks into the sun's own light on the stone)
  const fleck = smoothstep(0.5, 0.8, nB.g).mul(step(0.84, sh2)).mul(gFade);
  const toSun = pow(clamp(dot(normalize(V.negate().add(vec3(0, 2, 0).mul(V.y))), ctx.day.sunDir), 0, 1), 6);
  const glint = vec3(1.0, 0.8, 0.5).mul(float(1).sub(smoothstep(0.01, 0.07, jd)).mul(float(1).sub(joint)).mul(fleck)).mul(float(1).sub(dip)).mul(sunUp).mul(toSun).mul(2.2);
  mat.emissiveNode = alb.mul(fill).add(mirror.mul(open.mul(0.4).add(0.6))).add(glint.mul(float(1).sub(inPlate)));
  (mat as N).receivedShadowNode = ctx.day.received;

  void normalView;
  return { material: mat, water, target: reflection.target, reflection, plate };
}
