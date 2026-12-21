// The kit material: one lit node material for every opaque kit surface (bible 1.3).
// A vertex's surface id picks concrete, tile, paint, rust, timber, cloth and so on;
// stains, drips, chips and wetness come from world position and the face's own
// coordinates, so no two walls match and one program draws the whole city.
import * as THREE from 'three/webgpu';
import {
  attribute, positionWorld, positionView, normalWorldGeometry, normalViewGeometry, texture, vec2, vec3, float,
  floor, fract, abs, step, smoothstep, mix, min, max, dot, normalize, hash, exp, sin, clamp, dFdx, dFdy, fwidth,
  cameraPosition, uniform, sqrt, screenCoordinate,
} from './tsl';
import { S } from './geo';
import { weathering } from './weathering';
import { notices } from './notices';
import type { LampField } from './lamps';
import type { LookTier } from './tier';
import { DAY, type Day } from './day';
import { M } from '../metrics';

/** a bay's width in its own units (modules.ts BAY_W) */
const BAY = 3.2;

type N = any;

/** What every look material shares. Built once by createLook(). */
export interface LookCtx {
  showers?: import('./showers').Showers;
  tier: LookTier;
  noise: THREE.Texture;
  lamps: LampField;
  /** the day rig: how much day there is at a height, the sun, the far shadow */
  day: Day;
  /** seconds; the app sets it, so a clip can step it by hand */
  time: N;
  /** 0 dry .. 1 soaked */
  wet: N;
  /** a number written into every shader's text: change it to defeat the browser's pipeline cache and time a cold load */
  salt?: number;
  /** true on the WebGL2 backend */
  isGL: boolean;
}

/** Perturb the view normal by a height in metres, from screen derivatives (Mikkelsen). */
export function bumpNormal(height: N, n: N = normalViewGeometry): N {
  const sx = dFdx(positionView), sy = dFdy(positionView);
  const r1 = sy.cross(n), r2 = n.cross(sx);
  const det = sx.dot(r1);
  const grad = det.sign().mul(dFdx(height).mul(r1).add(dFdy(height).mul(r2)));
  return det.abs().mul(n).sub(grad).normalize();
}

/** World-space texture coordinates for any face: across and up a wall, x and z on a floor. */
export function wallUV(): N {
  const P = positionWorld, Ng = normalWorldGeometry;
  const flat = step(0.6, abs(Ng.y));
  const T = normalize(vec3(Ng.z, 0, Ng.x.negate()).add(vec3(1e-5, 0, 0)));
  return mix(vec2(dot(P, T), P.y), P.xz, flat);
}

const RUST_DARK = vec3(0.09, 0.035, 0.018), RUST_LIGHT = vec3(0.24, 0.1, 0.04);

export function makeKitMaterial(ctx: LookCtx): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial();
  const aCol = attribute('aCol', 'vec4'), aFace = attribute('aFace', 'vec4');
  // (the whole part of a bay's seed says what hangs over its wall: kit.ts AddOpts.shade)
  const seedAll = attribute('aSeed', 'float'), over = floor(seedAll.mul(0.5).add(0.001)), seed = seedAll.sub(over.mul(2)), tint = attribute('aTint', 'vec3');
  const sid = floor(aCol.a.add(0.02));
  const tintable = step(0.25, fract(aCol.a.add(0.02)));
  const is = (id: number) => step(abs(sid.sub(id)), 0.25);
  const any = (...ids: number[]) => ids.map(is).reduce((a, b) => a.add(b));

  const P = positionWorld, Ng = normalWorldGeometry;
  const dayP = ctx.day.at(P);
  const flatUp = step(0.6, Ng.y);
  const wall = step(abs(Ng.y), 0.6);
  const uvw = wallUV();
  const nA = texture(ctx.noise, uvw.mul(0.043));
  const nB = texture(ctx.noise, uvw.mul(0.37).add(seed.mul(7.31)));
  const nC = texture(ctx.noise, uvw.mul(2.9));
  const stacked = !!ctx.day.field;
  // Fine stone in a two metre patch, with larger water stains crossing it.
  // Offset both in a much slower field so repeated bays do not repeat the wear.
  const micro = stacked ? texture(weathering(), uvw.mul(0.53).add(nA.rg.mul(0.062)).add(seed))
    : texture(ctx.noise, vec2(uvw.x.add(uvw.y.mul(0.45)), uvw.y.sub(uvw.x.mul(0.45))).mul(8.6));
  const water = stacked ? texture(weathering(), uvw.mul(vec2(0.282, 0.105)).add(nA.gr.mul(0.037)).add(seed.mul(1.77))) : nB;
  // runs of water: wide and soft, a finer set inside them
  const dripTex = texture(ctx.noise, uvw.mul(vec2(0.31, 0.017)).add(seed)).r.mul(0.7).add(texture(ctx.noise, uvw.mul(vec2(1.9, 0.06)).add(0.5)).g.mul(0.42));

  const fu = aFace.x, fv = aFace.y, fw = aFace.z, fh = aFace.w;
  const edge = min(min(fu, fw.sub(fu)), min(fv, fh.sub(fv)));
  const fromTop = fh.sub(fv);
  // causes: water runs down from top edges, dirt splashes up from the bottom, damp sits in patches
  const drip = wall.mul(smoothstep(0.56, 0.8, dripTex.add(nA.g.mul(0.2)))).mul(exp(fromTop.mul(-0.45)).mul(0.8).add(0.2))
    .mul(stacked ? water.g.mul(0.83).add(0.32) : 1);
  const splash = wall.mul(exp(fv.mul(-2.6))).mul(nB.r.add(0.4));
  const patch = smoothstep(0.5, 0.85, nA.r);
  // the sunlit city is a kept one: a trace of dirt, a fleck of rust at an edge, no peeling (the undercity keeps it all)
  // (a stacked city by openness keeps nearly all of its dirt in the sun too: `clean` is how kept a wall is)
  const clean: N = ctx.day.field ? dayP.mul(0.2) : dayP;
  const kept = mix(float(1), float(0.06), clean);
  const grime = clamp(drip.mul(0.8).add(splash.mul(0.5)).add(patch.mul(stacked ? 0.23 : 0.35)), 0, 1).mul(mix(float(1), float(0.1), clean));
  const wear = stacked ? float(1).sub(smoothstep(0, 0.008, edge.sub(nC.a.mul(micro.a).mul(0.015)))) :
    float(1).sub(smoothstep(0.0, 0.022, edge.sub(nC.a.mul(0.04))));

  const base = aCol.rgb.mul(mix(vec3(1), tint, tintable));
  const dirt = mix(vec3(0.3, 0.31, 0.27), vec3(0.62, 0.58, 0.5), clean);
  // (in the stacked city iron is old and brown under soot: no orange)
  const rustCol = mix(RUST_DARK, RUST_LIGHT, nC.r).mul(ctx.day.field ? vec3(0.46, 0.36, 0.3) : vec3(1));
  const rustSum = nB.r.mul(mix(float(0.45), float(0.3), clean)).add(nC.a.mul(0.25)).add(wear.mul(stacked ? 0.43 : 0.7)).add(drip.mul(0.3)).add(splash.mul(0.2)).add(nA.g.mul(0.2));

  // 0 concrete
  let c0: N = base.mul(mix(nB.r.mul(0.44).add(0.78), nB.r.mul(0.16).add(0.92), clean)).mul(nC.r.mul(0.16).add(0.92));
  c0 = mix(c0, c0.mul(dirt), grime);
  c0 = mix(c0, base.mul(1.3), wear.mul(0.35));
  const h0 = nC.r.mul(stacked ? 0.0016 : 0.003).add(nB.r.mul(0.004)).sub(wear.mul(0.004));

  // 1 painted plaster, peeling to the render under it
  const peel = stacked ? smoothstep(0.77, 0.88, nB.g.mul(0.23).add(nA.r.mul(0.19)).add(micro.r.mul(0.36))
    .add(water.g.mul(0.20)).add(micro.b.mul(0.36)).add(wear.mul(0.33)).add(grime.mul(0.37)).add(nC.a.mul(0.15))) :
    smoothstep(0.6, 0.66, nB.g.mul(0.55).add(nA.r.mul(0.35)).add(wear.mul(0.5)).add(nC.a.mul(0.15))).mul(float(1).sub(clean));
  let c1: N = mix(base.mul(nB.r.mul(stacked ? 0.15 : 0.3).add(stacked ? 0.925 : 0.85)), mix(vec3(0.3, 0.29, 0.27), vec3(0.66, 0.63, 0.56), clean).mul(nC.r.mul(0.5).add(0.7)).mul(stacked ? 0.60 : 1), peel);
  c1 = mix(c1, c1.mul(dirt), grime);
  const r1 = mix(float(0.7), float(0.9), peel);
  const h1 = peel.mul(stacked ? -0.0018 : -0.003).add(nC.r.mul(stacked ? 0.0009 : 0.002));

  // 2 glazed tile, some fallen
  const tg = uvw.mul(9.0);
  const tcell = floor(tg);
  const th = hash(tcell.x.add(tcell.y.mul(57.0)).add(1000));
  const tileFade = float(1).sub(smoothstep(0.25, 0.7, fwidth(tg.x).add(fwidth(tg.y))));
  const tgEdge = max(abs(fract(tg.x).sub(0.5)), abs(fract(tg.y).sub(0.5)));
  const grout = (stacked ? smoothstep(0.455, 0.494, tgEdge) :
    max(step(fract(tg.x), 0.09), step(fract(tg.y), 0.09))).mul(tileFade);
  const fallen = stacked ? smoothstep(0.854, 0.905, th.mul(0.48).add(nA.r.mul(0.30)).add(water.r.mul(0.21)).add(nC.g.mul(0.073))).mul(tileFade) :
    smoothstep(0.66, 0.68, nB.g.mul(0.7).add(nA.r.mul(0.3)).add(th.mul(0.14).mul(tileFade)));
  const tgap = max(grout, fallen);
  const mortar = stacked ? mix(base.mul(0.47).add(vec3(0.036, 0.028, 0.018)), vec3(0.117, 0.102, 0.083), fallen) : vec3(0.21, 0.2, 0.19);
  let c2: N = mix(base.mul(th.sub(0.5).mul(stacked ? 0.34 : 0.5).mul(tileFade).add(1)), mortar.mul(nC.r.add(0.5)), max(grout.mul(0.8), fallen));
  c2 = c2.mul(float(1).sub(grime.mul(0.55)));
  const r2 = mix(stacked ? th.mul(0.18).add(0.17) : float(0.1), float(0.85), tgap);
  const h2 = stacked ? tgap.mul(-0.0014).sub(smoothstep(0.32, 0.5, tgEdge).mul(tileFade).mul(0.0012)) : tgap.mul(-0.003);

  // 3 painted metal rusting from its edges and drips
  const pitting = stacked ? rustSum.add(micro.r.sub(0.55).mul(0.71)).add(water.g.mul(0.14)) : rustSum;
  const rust3 = smoothstep(stacked ? 0.74 : 0.62, stacked ? 0.93 : 0.82, pitting).mul(kept);
  const c3 = mix(base.mul(nB.g.mul(0.3).add(0.85)), rustCol, rust3).mul(float(1).sub(grime.mul(0.3)));
  const r3 = mix(float(0.32), float(0.85), rust3);
  const h3 = rust3.mul(nC.r).mul(0.002);

  // 4 bare metal
  const rust4 = smoothstep(stacked ? 0.78 : 0.64, stacked ? 0.98 : 0.82, pitting).mul(kept);
  const c4 = mix(base.mul(nB.r.mul(0.4).add(0.8)), rustCol, rust4);
  const r4 = mix(float(0.36), float(0.8), rust4).add(nC.r.mul(0.1));
  const m4 = float(stacked ? 0.61 : 0.9).mul(float(1).sub(rust4));

  // 5 timber: planks along the long side of the face, grain along them
  const along = step(fh, fw); // 1 when the face is wider than tall
  const pu = mix(fu, fv, along), pv = mix(fv, fu, along);
  const grain = texture(ctx.noise, vec2(pu.mul(3.1).add(floor(pu.mul(6.5)).mul(0.37)), pv.mul(0.2)).add(seed)).b;
  const gap = step(fract(pu.mul(6.5).add(seed.mul(3))), 0.045);
  const c5 = base.mul(grain.mul(0.8).add(0.55)).mul(float(1).sub(gap.mul(0.75))).mul(float(1).sub(grime.mul(0.4)));
  const h5 = gap.mul(-0.004).add(grain.mul(0.0015));

  // 6 cloth and tarpaulin
  const c6 = base.mul(nB.r.mul(0.35).add(0.8)).mul(float(1).sub(grime.mul(0.25)));
  const h6 = nB.r.mul(0.01);

  // 7 dressed stone in courses
  const sg = uvw.mul(vec2(1.4, 2.2));
  const srow = floor(sg.y);
  const sx = sg.x.add(srow.mul(0.5));
  const joint = max(step(fract(sx), 0.03), step(fract(sg.y), 0.045));
  const shs = hash(floor(sx).add(srow.mul(31)).add(500));
  const c7 = base.mul(shs.mul(0.4).add(0.75)).mul(nB.r.mul(0.3).add(0.85)).mul(float(1).sub(joint.mul(0.6))).mul(float(1).sub(grime.mul(0.5)));
  const h7 = joint.mul(-0.004).add(nC.r.mul(0.002));

  // 8 roof tile: round ribs down the slope, courses across it
  const ribT = fract(fu.div(0.24)).mul(2).sub(1);
  const rib = sqrt(max(float(1).sub(ribT.mul(ribT)), 0.0));
  const course = fract(fv.div(0.3));
  const ribFade = float(1).sub(smoothstep(0.5, 1.4, fwidth(fu.div(0.24))));
  const moss = smoothstep(0.55, 0.8, nB.g.add(float(1).sub(rib).mul(0.3)));
  let c8: N = base.mul(mix(float(0.8), rib.mul(0.55).add(0.5), ribFade)).mul(hash(floor(fu.div(0.24)).add(floor(fv.div(0.3)).mul(17))).mul(0.3).add(0.8));
  c8 = mix(c8, vec3(0.05, 0.07, 0.035), moss.mul(0.55)).mul(float(1).sub(grime.mul(0.35)));
  const h8 = rib.mul(0.035).add(course.mul(0.012)).mul(ribFade);

  // 9 emitters: the colour is the light, in HDR
  const c9 = base.min(1).mul(mix(float(0.25), float(0.75), dayP));

  // 10 rubber, cable, tyre
  const c10 = base.mul(nC.r.mul(0.3).add(0.8));

  // 11 corrugated sheet
  const corrFade = float(1).sub(smoothstep(0.6, 1.6, fwidth(fu.div(0.09))));
  const corr = sin(fu.mul(Math.PI * 2 / 0.09)).mul(corrFade);
  const ends = float(1).sub(smoothstep(0.0, 0.3, min(fv, fromTop)));
  const rust11 = smoothstep(0.5, 0.72, nB.r.mul(0.45).add(nC.a.mul(0.2)).add(drip.mul(0.4)).add(ends.mul(0.35)).add(nA.g.mul(0.25))).mul(kept);
  const c11 = mix(base.mul(nB.g.mul(0.3).add(0.8)).mul(corr.mul(0.12).add(0.88)), rustCol, rust11);
  const r11 = mix(float(0.34), float(0.8), rust11);
  const m11 = float(0.6).mul(float(1).sub(rust11)).mul(float(1).sub(tintable));
  const h11 = corr.mul(0.009);

  // 12 foliage, 13 gilding, 14 cinnabar lacquer, 15 paper
  // (by where it is in the world, and not by its face: a round crown's own picture ran in streaks to its poles)
  const leafN = texture(ctx.noise, vec2(P.x.add(P.y.mul(0.6)), P.z.sub(P.y.mul(0.6))).mul(0.47));
  const c12 = base.mul(leafN.g.mul(0.7).add(0.62)).mul(leafN.r.mul(0.4).add(0.8));
  const c13 = base.mul(nB.r.mul(0.3).add(0.85)).mul(float(1).sub(grime.mul(0.45)));
  const r13 = nC.r.mul(0.25).add(0.26);
  const chipped = wear.mul(0.6).add(smoothstep(0.7, 0.78, nB.g.add(nC.a.mul(0.2))).mul(0.6)).mul(kept);
  const c14 = mix(base.mul(nB.r.mul(0.25).add(0.85)), vec3(0.1, 0.06, 0.04), chipped.min(1)).mul(float(1).sub(grime.mul(0.3)));
  const r14 = mix(float(0.2), float(0.7), chipped.min(1));
  const c15 = base.mul(nC.r.mul(0.25).add(0.8)).mul(float(1).sub(patch.mul(0.3))).mul(float(1).sub(grime.mul(0.3)));

  const pairs: [number, N][] = [
    [S.concrete, c0], [S.plaster, c1], [S.tile, c2], [S.paintedMetal, c3], [S.bareMetal, c4], [S.timber, c5], [S.cloth, c6],
    [S.stone, c7], [S.roofTile, c8], [S.emissive, c9], [S.rubber, c10], [S.corrugated, c11], [S.foliage, c12], [S.gold, c13],
    [S.lacquer, c14], [S.paper, c15],
  ];
  let alb: N = vec3(0);
  for (const [id, c] of pairs) alb = alb.add(c.mul(is(id)));
  // the kit's paints were mixed to be seen by lamp: in sun they are lifted, walls most, and their colour kept
  const lift = any(S.concrete, S.plaster, S.tile, S.stone).mul(0.42).add(any(S.lacquer, S.roofTile, S.cloth, S.paper).mul(0.36)).add(any(S.timber, S.paintedMetal, S.corrugated).mul(0.3)).add(is(S.foliage).mul(0.7));
  const lum = dot(alb, vec3(0.3, 0.55, 0.15));
  alb = mix(alb, mix(vec3(lum), alb, stacked ? 1.05 : 1.3).max(0).mul(lift.add(1)).min(0.9), dayP);

  // ---- by day a great blank wall is not left blank ----
  // A plain upright face of concrete or plaster more than 5 m each way is somebody's wall: it has a painted dado and
  // its storeys' courses; a tall one has windows, or a mural of the sun over hills and water; bills are pasted on it
  // at head height, a rain pipe runs down it, green hangs over its top. Which of these, a face at a time, from where
  // its plane lies. All of it is paint: no triangle, no draw. Far off it settles to its mean.
  // (by openness a bare wall is a wall of homes whatever light it stands in)
  const big = wall.mul(any(S.concrete, S.plaster)).mul(float(1).sub(tintable)).mul(step(4.6, fh)).mul(step(ctx.day.field ? 3 : 5, fw)).mul(ctx.day.field ? ctx.day.k : dayP);
  const key = hash(abs(floor(dot(P, Ng).mul(2).add(0.25))).add(floor(fw.mul(3.1)).mul(7)).add(floor(fh.mul(1.7)).mul(131)));
  const k2 = fract(key.mul(57.3)), k3 = fract(key.mul(113.1)), k4 = fract(key.mul(7.71)), k5 = fract(key.mul(31.7));
  const seenW = float(1).sub(smoothstep(0.12, 0.45, fwidth(fu).add(fwidth(fv))));
  let dec: N = alb, glassW: N = float(0);
  // storeys' courses and the dado with its line
  const courseW = float(1).sub(smoothstep(0.0, 0.04, abs(fract(fv.div(3.5).add(0.5)).sub(0.5)).mul(3.5))).mul(step(1.5, fv)).mul(seenW);
  dec = dec.mul(float(1).sub(courseW.mul(0.35)));
  const dadoCol = mix(mix(vec3(0.27, 0.07, 0.05), vec3(0.06, 0.19, 0.15), step(0.4, k2)), vec3(0.13, 0.16, 0.21), step(0.75, k2)).mul(nB.r.mul(0.3).add(0.85));
  dec = mix(dec, dadoCol, step(fv, 1.1));
  dec = mix(dec, vec3(0.6, 0.54, 0.4), step(abs(fv.sub(1.14)), 0.035).mul(seenW));
  // windows: a grid of flats above the ground storey
  const gx = fu.sub(fract(fw.div(3.2)).mul(1.6)).div(3.2), gy = fv.div(3.5), wx = fract(gx), wy = fract(gy), cxw = floor(gx), cyw = floor(gy);
  const whash = hash(cxw.mul(17.3).add(cyw.mul(131.7)).add(key.mul(977))), wh2 = fract(whash.mul(43.7));
  const flats = step(key, 0.56).mul(step(7.4, fh)).mul(step(1, cyw)).mul(step(cyw.add(1.12), fh.div(3.5))).mul(step(0, gx)).mul(step(gx, floor(fw.div(3.2)))).mul(step(0.16, whash));
  const inWin = step(0.24, wx).mul(step(wx, 0.76)).mul(step(0.3, wy)).mul(step(wy, 0.74));
  const inFrame = step(0.21, wx).mul(step(wx, 0.79)).mul(step(0.27, wy)).mul(step(wy, 0.77));
  const bar = step(abs(wx.sub(0.5)), 0.012).add(step(abs(wy.sub(0.6)), 0.012)).min(1);
  const shut = step(0.84, wh2), blind = step(wy, 0.74).mul(step(float(0.74).sub(fract(wh2.mul(9.1)).mul(0.24)), wy));
  const shutCol = mix(vec3(0.07, 0.3, 0.27), vec3(0.42, 0.1, 0.07), step(0.5, k3)).mul(sin(wy.mul(180)).mul(0.12).add(0.88));
  const paneCol = mix(mix(vec3(0.02, 0.03, 0.04), vec3(0.5, 0.46, 0.36), blind.mul(0.8)), shutCol, shut);
  let winCol: N = mix(vec3(0.52, 0.5, 0.44), mix(paneCol, vec3(0.5, 0.48, 0.42), bar.mul(float(1).sub(shut))), inWin);
  const sill = step(0.225, wy).mul(step(wy, 0.27)).mul(step(0.19, wx)).mul(step(wx, 0.81));
  const meanW = mix(dec, vec3(0.1, 0.11, 0.12), 0.22);
  dec = mix(dec, mix(meanW, mix(mix(dec, dec.mul(0.55), sill), winCol, inFrame), seenW), flats);
  glassW = flats.mul(inWin).mul(float(1).sub(shut)).mul(float(1).sub(blind)).mul(seenW);
  // or a mural: the sun over hills and water, in the city's own colours, inside a gilt line
  const mTop = min(fh.sub(0.5), 6.6), mH = mTop.sub(1.5), mu = fu.sub(fw.mul(0.5)), mv = fv.sub(1.5);
  const inMural = step(0.56, key).mul(step(key, 0.76)).mul(step(8, fw)).mul(step(0.8, fu)).mul(step(fu, fw.sub(0.8))).mul(step(0, mv)).mul(step(mv, mH));
  const sunAt = vec2(mu.add(fw.mul(0.16)), mv.sub(mH.mul(0.64))), sunR = mH.mul(0.24);
  const disc = step(dot(sunAt, sunAt), sunR.mul(sunR)), ring = step(dot(sunAt, sunAt), sunR.mul(sunR).mul(1.7)).mul(float(1).sub(step(dot(sunAt, sunAt), sunR.mul(sunR).mul(1.35))));
  const hills = step(mv, mH.mul(0.56).sub(abs(fract(mu.div(7).add(0.3)).sub(0.5)).mul(mH.mul(0.9))));
  const hills2 = step(mv, mH.mul(0.44).sub(abs(fract(mu.div(4.6).add(0.7)).sub(0.5)).mul(mH.mul(0.7))));
  const sea = step(mv, mH.mul(0.2).add(sin(mu.mul(2.1)).mul(0.13))), sea2 = step(mv, mH.mul(0.11).add(sin(mu.mul(3.0).add(1.3)).mul(0.1)));
  let mural: N = vec3(0.62, 0.53, 0.36);
  mural = mix(mural, vec3(0.62, 0.42, 0.1), ring);
  mural = mix(mural, vec3(0.55, 0.08, 0.05), disc);
  mural = mix(mural, vec3(0.2, 0.4, 0.3), hills);
  mural = mix(mural, vec3(0.1, 0.27, 0.22), hills2);
  mural = mix(mural, vec3(0.08, 0.3, 0.34), sea);
  mural = mix(mural, vec3(0.05, 0.16, 0.24), sea2);
  const mEdge = min(min(mv, mH.sub(mv)), min(fu.sub(0.8), fw.sub(0.8).sub(fu)));
  mural = mix(mural, vec3(0.6, 0.42, 0.12), step(mEdge, 0.07)).mul(nB.r.mul(0.24).add(0.86));
  dec = mix(dec, mural, inMural);
  // bills at head height, in runs
  const px = fu.div(0.62), pcl = floor(px), pa = fract(px), ph = hash(pcl.mul(3.7).add(key.mul(311))), ph2 = fract(ph.mul(23.3));
  const run = step(0.5, hash(floor(px.div(5)).add(key.mul(71)))).mul(step(0.3, k4));
  const billV = fv.sub(1.34).sub(ph2.mul(0.16)).div(0.78);
  const bill = step(0.08, pa).mul(step(pa, 0.92)).mul(step(0, billV)).mul(step(billV, 1)).mul(step(0.4, ph)).mul(run).mul(float(1).sub(inMural)).mul(seenW);
  const paper = mix(mix(vec3(0.6, 0.55, 0.42), vec3(0.62, 0.48, 0.12), step(0.6, ph2)), mix(vec3(0.5, 0.1, 0.07), vec3(0.3, 0.42, 0.5), step(0.5, ph)), step(0.8, ph2));
  if (stacked && typeof document !== 'undefined') {
    const index = floor(fract(ph.mul(17.91)).mul(8));
    const bv = billV.add(pa.sub(0.5).mul(ph2.sub(0.5)).mul(0.16));
    const uv = vec2(pa.sub(0.08).div(0.84).clamp(0.018, 0.982).add(index.sub(floor(index.div(4)).mul(4))).mul(0.25),
      bv.clamp(0.01, 0.99).add(floor(index.div(4))).mul(0.5));
    const ink = texture(notices(), uv);
    const keep = step(0.08, pa).mul(step(pa, 0.92)).mul(step(0, bv)).mul(step(bv, 1)).mul(step(0.38, ph)).mul(run)
      .mul(inMural.oneMinus()).mul(seenW).mul(ink.a).mul(micro.b.mul(0.4).oneMinus());
    dec = mix(dec, ink.rgb.mul(water.r.mul(0.24).add(0.62)), keep);
  } else {
    dec = mix(dec, mix(paper, paper.mul(0.25), step(0.78, billV).add(step(abs(billV.sub(0.4)), 0.03)).add(step(abs(billV.sub(0.26)), 0.02)).min(1)), bill);
  }
  // a rain pipe, round in the light, with its brackets
  const pipeX = fw.mul(k2.mul(0.7).add(0.15)), pd = abs(fu.sub(pipeX));
  const pipe = step(pd, 0.07).mul(step(0.5, k5)).mul(float(1).sub(inMural)).mul(seenW);
  const strap = step(pd, 0.11).mul(step(fract(fv.div(1.9)), 0.035)).mul(step(0.5, k5)).mul(float(1).sub(inMural)).mul(seenW);
  dec = mix(dec, vec3(0.1, 0.14, 0.13).mul(float(1.25).sub(pd.div(0.07).mul(pd.div(0.07)).mul(0.9))), pipe);
  dec = mix(dec, vec3(0.07, 0.08, 0.08), strap);
  dec = mix(dec, dec.mul(0.6), step(pd.sub(0.1), 0.06).mul(step(0.07, pd)).mul(step(0.5, k5)).mul(float(1).sub(inMural)).mul(seenW).mul(step(pipeX, fu)));
  // green hanging over the top, in falls of its own length
  const fallN = texture(ctx.noise, vec2(fu.mul(0.045).add(key.mul(5.1)), key.mul(3.3))).g;
  const fall = stacked ? smoothstep(0.52, 0.91, fallN.add(nA.b.sub(0.5).mul(0.26))).mul(min(fh.mul(0.41), 3.7))
    .add(nC.g.sub(0.58).mul(0.55)).add(nB.b.sub(0.57).mul(1.15)).add(water.g.mul(0.94)) :
    smoothstep(0.42, 0.78, fallN).mul(min(fh.mul(0.55), 5.5)).add(nC.g.sub(0.5).mul(0.7)).add(nB.b.sub(0.5).mul(0.5));
  const vineOn = step(0.5, k3).mul(step(fromTop, fall)).mul(step(0.02, fall));
  const leafCol = mix(vec3(0.04, 0.12, 0.03), vec3(0.12, 0.27, 0.05), smoothstep(0.3, 0.7, nC.r)).mul(nB.g.mul(0.5).add(0.75));
  const ivy = stacked ? leafCol.mul(vec3(0.69, 0.72, 0.81)).mul(nB.b.mul(0.95).add(0.55)).mul(micro.r.mul(0.9).add(0.48)) : leafCol;
  dec = mix(dec, ivy, vineOn);
  alb = mix(alb, dec, big);
  // and the underside of a broad deck is grey concrete in coffers between beams 4 m apart, with a run of pipes
  const soffit = step(Ng.y, -0.5).mul(any(S.concrete, S.plaster, S.stone)).mul(float(1).sub(tintable)).mul(step(1.4, min(fw, fh))).mul(step(5, max(fw, fh))).mul(dayP);
  const bu = abs(fract(fu.div(4)).sub(0.5)), bv = abs(fract(fv.div(4)).sub(0.5));
  const beamS = max(step(0.44, bu), step(0.44, bv)), lipS = max(step(0.4, bu), step(0.4, bv)).mul(float(1).sub(beamS));
  const runS = fract(mix(fu, fv, step(fw, fh)).div(9)), pipeS = max(step(abs(runS.sub(0.3)), 0.012), step(abs(runS.sub(0.36)), 0.02)).mul(seenW);
  const grey = dot(alb, vec3(0.3, 0.5, 0.2));
  alb = mix(alb, mix(mix(alb, vec3(grey), 0.6).mul(beamS.mul(0.3).add(0.62)).mul(float(1).sub(lipS.mul(0.4))), vec3(0.22, 0.1, 0.05), pipeS), soffit);

  const roughDry: N = is(S.concrete).mul(0.88)
    .add(is(S.plaster).mul(r1)).add(is(S.tile).mul(r2)).add(is(S.paintedMetal).mul(r3)).add(is(S.bareMetal).mul(r4))
    .add(is(S.timber).mul(0.75)).add(is(S.cloth).mul(0.6)).add(is(S.stone).mul(0.6)).add(is(S.roofTile).mul(0.3))
    .add(is(S.emissive).mul(0.4)).add(is(S.rubber).mul(0.55)).add(is(S.corrugated).mul(r11)).add(is(S.foliage).mul(0.86))
    .add(is(S.gold).mul(r13)).add(is(S.lacquer).mul(r14)).add(is(S.paper).mul(0.8));
  const metal: N = is(S.bareMetal).mul(m4).add(is(S.corrugated).mul(m11)).add(is(S.gold).mul(0.45));
  const height: N = is(S.concrete).mul(h0).add(is(S.plaster).mul(h1)).add(is(S.tile).mul(h2)).add(is(S.paintedMetal).mul(h3))
    .add(is(S.timber).mul(h5)).add(is(S.cloth).mul(h6)).add(is(S.stone).mul(h7)).add(is(S.roofTile).mul(h8)).add(is(S.corrugated).mul(h11));

  // rain: up faces soak, walls take it in runs, undersides stay dry
  const porous = any(S.concrete, S.plaster, S.stone, S.timber, S.cloth, S.paper).mul(0.8).add(0.2);
  const wetAmt = ctx.wet.mul(clamp(flatUp.add(wall.mul(drip.mul(0.6).add(nA.g.mul(0.3)).add(0.3))), 0, 1));
  // by day, after the shower, a stone or concrete floor is as the Square's paving is: water in its dips, damp round
  // them, dark where damp, and the sky sharp in the water (a sloping road and a stair's treads as well)
  const paved = flatUp.mul(any(S.concrete, S.stone)).mul(dayP).mul(ctx.wet);
  const lowP = nA.g.mul(0.62).add(nB.r.mul(0.3)).add(nA.r.mul(0.2));
  const dipP = smoothstep(0.43, 0.66, lowP).mul(paved), dampP = smoothstep(0.2, 0.46, lowP).mul(0.3).add(0.7).mul(paved);
  let albWet = alb.mul(mix(float(1), float(0.6), wetAmt.mul(porous))).mul(mix(float(1), float(0.62), dampP)).mul(mix(float(1), float(0.82), dipP));
  // (leaves hold the rain in beads: a wet tree is not a glazed one)
  const roughWet = mix(roughDry, min(roughDry, nC.r.mul(0.14).add(0.16)), wetAmt.mul(0.85).mul(float(1).sub(is(S.foliage).mul(0.85))));
  let rough = mix(mix(mix(roughWet, mix(float(0.36), float(0.12), dampP).add(nC.a.mul(0.06)), paved), float(0.03), dipP), float(0.1), glassW.mul(big));
  let relief = height;
  if (stacked) {
    // Cement shows the fine stone inside it. Paint on well-handled steel
    // polishes along its edges and wears through to clean, brighter metal.
    const cement = any(S.concrete, S.stone, S.plaster);
    const hard = any(S.paintedMetal, S.bareMetal, S.lacquer, S.gold);
    const bevel = smoothstep(0, 0.012, edge).oneMinus().mul(hard);
    const steel = any(S.paintedMetal, S.bareMetal);
    const rubbed = steel.mul(grain.sub(0.5)).mul(float(1).sub(rust4)).mul(micro.r.mul(0.65).add(0.12));
    const scuff = bevel.mul(micro.r.mul(0.5).add(0.16)).mul(nC.a)
      .add(steel.mul(micro.b).mul(nC.r).mul(0.65)).min(1);
    const speck = micro.r.sub(0.5).mul(0.56).add(water.r.sub(0.5).mul(0.18)).add(nC.b.sub(0.5).mul(0.14));
    const face = wall.mul(cement).mul(step(1.7, min(fw, fh)));
    const broad = face.mul(smoothstep(2.4, 4, fw));
    const aa = min(float(0.18), fwidth(fu).add(fwidth(fv)).mul(0.48));
    // A storey is built in lifts. A shallow reveal and a narrow bright
    // edge give the joint a lip, with a long stain below it after a shower.
    const width = mix(float(1.85), float(3.25), is(S.plaster));
    const u = fract(fu.div(width).add(key)).mul(width), v = fract(fv.div(3.5)).mul(3.5);
    const dist = min(min(u, width.sub(u)), min(v, float(3.5).sub(v)));
    const joint = broad.mul(smoothstep(0, aa.add(0.019), dist).oneMinus()).mul(smoothstep(0.13, 0.011, aa));
    const lip = broad.mul(smoothstep(0.063, 0.024, v)).mul(smoothstep(0.13, 0.01, aa));
    const streaks = water.g.mul(0.58).add(micro.g.mul(0.26)).mul(face).mul(exp(fromTop.mul(-0.71)).add(exp(v.sub(3.5).mul(0.88))).add(0.5));
    const cracks = micro.b.mul(0.46).add(water.b.mul(nA.g).mul(0.55)).mul(cement);
    const stain = streaks.mul(0.47).add(cracks).add(joint.mul(0.44)).sub(lip.mul(0.16)).clamp(-0.2, 0.85);
    const foot = exp(fv.mul(-4)).mul(0.59).add(exp(fromTop.mul(-3.4)).mul(0.34));
    const sides = exp(min(fu, fw.sub(fu)).mul(-5)).mul(0.21);
    const dark = foot.add(sides).mul(face);
    const grit = speck.mul(cement.add(hard.mul(0.6))).add(rubbed.mul(0.24));
    const glaze = is(S.tile).mul(tgap.oneMinus());
    const calcium = glaze.mul(water.g.add(micro.b.mul(0.6))).mul(0.14);
    albWet = mix(albWet.mul(grit.add(1)).mul(dark.oneMinus()).mul(stain.oneMinus()),
      vec3(0.35, 0.32, 0.26), scuff.add(calcium));
    rough = mix(rough.add(grit.mul(0.38)).sub(streaks.mul(0.21)).add(rubbed.mul(0.23)).add(calcium), float(0.145), bevel);
    relief = height.add(micro.a.mul(0.00135).mul(cement)).sub(bevel.mul(0.0037)).sub(joint.mul(0.007)).sub(cracks.mul(0.0016))
      .add(rubbed.mul(0.0008)).sub(scuff.mul(0.00065)).add(micro.a.mul(glaze).mul(0.00031));
  }

  // a bay's wall under what hangs over it: in its shadow as far down as the sun's height and the wall's turn to the
  // sun say, and short of sky close under it. Every storey has the line of shade under its slab's edge as well.
  const panel = wall.mul(step(abs(fh.sub(M.storeyHeight)), 0.02)).mul(step(abs(fw.sub(BAY)), 0.02)).mul(dayP);
  const o1 = step(abs(over.sub(1)), 0.25), o2 = step(abs(over.sub(2)), 0.25), o3 = step(abs(over.sub(3)), 0.25);
  const reach = o1.mul(1.05).add(o2.mul(1.3)).add(o3.mul(0.5));
  const drop = mix(fromTop, float(2.5).sub(fv), o2);
  const limit = reach.mul(ctx.day.sunDir.y).div(max(dot(Ng, ctx.day.sunDir), 0.04));
  const under = o2.mul(step(fv, 3.05)).mul(step(abs(fu.sub(BAY / 2)), 1.3)).add(o1).add(o3).min(1).mul(panel);
  const overLit = mix(float(1), smoothstep(limit.sub(0.07), limit.add(0.07), drop), under);
  const overOcc = float(1).sub(under.mul(exp(max(drop, 0).div(-0.7))).mul(0.42)).mul(float(1).sub(panel.mul(exp(fromTop.div(-0.12))).mul(0.2)));
  // (and all its light is less there, the sun's or not: under a balcony is the deepest shade a wall has)
  const overAll = float(1).sub(under.mul(exp(max(drop, 0).div(-1.1))).mul(0.5)).mul(float(1).sub(panel.mul(exp(fromTop.div(-0.1))).mul(0.3)));
  // how much sky it sees (day.ts openAt): the sky's fill and the room's reflection by all of it, the sun by a part
  const open = ctx.day.openAt(P, Ng).mul(overOcc);
  mat.colorNode = albWet.mul(open.mul(0.3).add(0.7)).mul(overAll);
  // (a pool has the sky by its own term below: the room's pale picture is kept out of it)
  // (and at a low angle that picture is the pale of the horizon, which a street's own walls hide: a wet road seen
  // far off is dark stone with the sky in its water, never a pale sheet)
  const lowP2 = float(1).sub(normalize(cameraPosition.sub(P)).y.clamp(0, 1)).pow(3);
  (mat as N).aoNode = open.mul(float(1).sub(dipP.mul(0.7))).mul(float(1).sub(paved.mul(lowP2).mul(0.72)));
  mat.roughnessNode = clamp(rough, 0.05, 1);
  mat.metalnessNode = metal;
  if (ctx.tier.bump) mat.normalNode = bumpNormal(relief);

  // light: the baked lamp field as soft fill; cloth takes it from both sides
  const off = float(1).sub(is(S.cloth));
  const fill = ctx.lamps.fill(P, Ng, off).mul(off.mul(0.55).add(0.45));
  const flick = sin(ctx.time.mul(9).add(seed.mul(80))).mul(sin(ctx.time.mul(23.7).add(seed.mul(31)))).mul(0.05).add(0.97);
  // a paper lantern is brighter where you look through to the flame
  const V = normalize(cameraPosition.sub(P));
  const core = dot(Ng, V).abs().mul(0.6).add(0.55);
  const self = is(S.emissive).mul(base).mul(flick).mul(core);
  const skyL = ctx.lamps.skyLight(P, Ng).mul(ctx.lamps.openAt(P.add(Ng.mul(ctx.lamps.cell * 0.75))));
  // by day the sun and the sky do the work: the lamps fade to a trace, and corners take less of the sky
  const thin = any(S.cloth, S.foliage, S.paper);
  const dayFill = ctx.day.bounceAt(P, Ng).mul(open.mul(0.6).add(0.4)).mul(overAll).add(ctx.day.throughAt(P, Ng).mul(thin));
  // the sky in the standing water of a paved floor, which has no mirror of its own: the half of it the room's picture leaves out
  // It is the sky over the road, deep and blue and never the pale of the horizon, or the cloth roofs' own colours
  // where one hangs in the way; less of it than a mirror's at a low angle, and broken by the stone's joints.
  const Rv = normalize(V.negate().add(vec3(0, 2, 0).mul(V.y.max(0)))), Fp = float(1).sub(V.y.clamp(0, 1)).pow(4).mul(0.6).add(0.06);
  const cloth = ctx.day.clothOver(P, Rv);
  const skyP = mix(vec3(0.13, 0.27, 0.6), vec3(DAY.zenith[0], DAY.zenith[1], DAY.zenith[2]), Rv.y.clamp(0, 1).pow(0.6));
  const inStone = is(S.stone), slabP = mix(float(1), shs.mul(0.5).add(0.5), inStone).mul(float(1).sub(joint.mul(inStone).mul(0.9)));
  const pool = mix(skyP, cloth.rgb.mul(1.5), cloth.a).mul(Fp).mul(dipP.add(dampP.mul(0.12))).mul(slabP).mul(open);
  mat.emissiveNode = albWet.mul(fill.mul(ctx.day.lamps(P)).add(skyL.mul(float(1).sub(dayP))).add(dayFill)).add(self.mul(ctx.day.kept(P, 0.12))).add(pool);
  (mat as N).receivedShadowNode = (shadow: N): N => ctx.day.received(shadow).mul(overLit);
  return mat;
}

/** Pattern ids for the see-through material, in aCol.a. */
export const MESH = { bars: 0, chain: 1, grid: 2, lattice: 3 } as const;

/** Bars, chain-link, grating and lattice: thin metal as a cut-out on a quad, so a cage costs ten triangles.
 *  Near, the cut is crisp; far, where a bar is thinner than a pixel, it dithers to its true coverage. */
export function makeMeshMaterial(ctx: LookCtx): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide });
  const aCol = attribute('aCol', 'vec4'), aFace = attribute('aFace', 'vec4');
  const seed = attribute('aSeed', 'float'), tint = attribute('aTint', 'vec3');
  const pid = floor(aCol.a.add(0.02));
  const tintable = step(0.25, fract(aCol.a.add(0.02)));
  const is = (id: number) => step(abs(pid.sub(id)), 0.25);
  const fu = aFace.x, fv = aFace.y;
  const line = (coord: N, pitch: number, width: number) => {
    const d = abs(fract(coord.div(pitch)).sub(0.5)).mul(pitch);
    // coverage of a bar of this width under a pixel of this size; many bars a pixel settle to their mean
    const fw = fwidth(coord).max(1e-5);
    const one = clamp(float(width / 2).sub(d).div(fw).add(0.5), 0, 1).mul(clamp(float(width * 2).div(fw), 0, 1));
    return mix(one, float(width / pitch), smoothstep(0.3, 0.7, fw.div(pitch)));
  };
  const bars = max(line(fu, 0.11, 0.016), line(fv, 0.5, 0.02));
  const chain = max(line(fu.add(fv), 0.085, 0.009), line(fu.sub(fv), 0.085, 0.009));
  const grid = max(line(fu, 0.045, 0.01), line(fv, 0.09, 0.012));
  const lattice = max(line(fu.add(fv), 0.16, 0.035), line(fu.sub(fv), 0.16, 0.035));
  const cov = is(MESH.bars).mul(bars).add(is(MESH.chain).mul(chain)).add(is(MESH.grid).mul(grid)).add(is(MESH.lattice).mul(lattice));
  const P = positionWorld, Ng = normalWorldGeometry;
  const ign = fract(float(52.9829189).mul(fract(dot(screenCoordinate.xy.add(ctx.time.mul(60).floor().mul(5.588)), vec2(0.06711056, 0.00583715)))));
  mat.maskNode = cov.greaterThan(ign.mul(0.9).add(0.05));
  const nC = texture(ctx.noise, wallUV().mul(2.9).add(seed));
  const dayP = ctx.day.at(P);
  const rust = smoothstep(0.45, 0.7, nC.r.mul(0.6).add(nC.a.mul(0.4))).mul(mix(float(1), float(0.06), dayP));
  const base = aCol.rgb.mul(mix(vec3(1), tint, tintable)).mul(mix(float(1), float(1.3), dayP));
  const alb = mix(base, mix(RUST_DARK, RUST_LIGHT, nC.g), rust.mul(0.7));
  mat.colorNode = alb;
  mat.roughnessNode = mix(float(0.35), float(0.8), rust);
  mat.metalnessNode = float(0.5).mul(float(1).sub(rust));
  mat.emissiveNode = alb.mul(ctx.lamps.at(P).mul(ctx.lamps.gain).mul(1 / Math.PI).mul(ctx.day.lamps(P)).add(ctx.day.bounceAt(P, Ng)));
  (mat as N).receivedShadowNode = ctx.day.received;
  return mat;
}

/** Shared uniforms helper. */
export function makeUniforms() {
  return { time: uniform(0), wet: uniform(1) };
}
