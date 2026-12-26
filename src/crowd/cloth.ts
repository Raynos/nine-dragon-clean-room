// What makes a street's clothes cloth and not clay: creases, a weave one can see from five metres, hems with their thread, and rubbed places. For everybody of the crowd,
// near (hero/materials.ts) and past six metres (lite.ts) alike, by day and by night. One small picture made on the page, nothing loaded, no draw more.
import * as THREE from 'three/webgpu';
import { Fn, If, attribute, cross, dFdx, dFdy, dot, float, fwidth, inverseSqrt, max, mix, normalize, normalView, positionView, smoothstep, texture, uniform, uv, vec4 } from 'three/tsl';
import { swatches, threads } from '../town/stitching';

/** Off for a comparison. Set it before anybody is made */
export const CLOTH = { on: true };
/** how deep the creases are, for the light and for the colour (`steep`: how dark their steep side is, which a street of soft light needs); how strong the weave; how dark a hem's fold and its band are */
export const SHOWS = { bend: uniform(0.3), crease: uniform(0.62), steep: uniform(0.55), weave: uniform(0.42), fold: uniform(0.72), band: uniform(0.2) };
const SIZE = 256, PHONE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

let made: THREE.DataTexture | null = null;
/** Creases of worn cotton, two thirds of a metre from edge to edge, and it repeats: red and green how it leans, blue how high it lies, alpha how much dye is left */
export function creases(): THREE.DataTexture {
  if (made) return made;
  const S = SIZE, T = Math.PI * 2, high = new Float32Array(S * S), left = new Float32Array(S * S); let seed = 7;
  const any = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // (a fold in worn cloth is a short stroke, nearly straight, steep on one side and soft on the other. Most hang or pull aslant; few lie across)
  for (let n = 0; n < 58; n++) {
    const x = any() * S, y = any() * S, big = n < 26, long = (big ? 48 + 52 * any() : 18 + 24 * any()), wide = (big ? 6 + 7 * any() : 3 + 3 * any()), lean = (any() < 0.82 ? (any() - 0.5) * 1.1 : Math.PI / 2 + (any() - 0.5) * 0.9), c = Math.cos(lean), d = Math.sin(lean), bow = (any() - 0.5) * 0.007, tall = (big ? 0.5 : 0.3) * (0.5 + 0.5 * any()), r = Math.ceil(long + wide * 3), way = any() < 0.5 ? 1 : -1;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const along = i * d + j * c, k = 1 - (along / long) ** 2; if (k <= 0) continue;
      const off = (i * c - j * d - bow * along * along) * way / wide, h = off < 0 ? Math.exp(-off * off * 3.2) : Math.exp(-off * off * 0.55); if (h < 0.01) continue;
      const o = ((Math.floor(y) + j + S * 4) % S) * S + ((Math.floor(x) + i + S * 4) % S); high[o] = Math.max(high[o], high[o] * 0.6 + tall * h * k * k);
    }
  }
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const u = i / S * T, v = j / S * T, a = Math.sin(u + 2 * v + 1) + Math.sin(2 * u - v + 2.3); left[j * S + i] = 0.5 + 0.16 * Math.sin(u + 3 * v + a) + 0.13 * Math.sin(4 * u - 2 * v + 2 * a) + 0.1 * Math.sin(9 * u + 7 * v + 3 * a) + 0.06 * (any() - 0.5); }
  const data = new Uint8Array(S * S * 4), h = (i: number, j: number): number => high[((j + S) % S) * S + ((i + S) % S)], byte = (x: number): number => Math.min(255, Math.max(0, Math.round(x * 255)));
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const k = (j * S + i) * 4; data[k] = byte(0.5 + (h(i - 1, j) - h(i + 1, j)) * 5); data[k + 1] = byte(0.5 + (h(i, j - 1) - h(i, j + 1)) * 5); data[k + 2] = byte(h(i, j)); data[k + 3] = byte(left[j * S + i]);
  }
  const t = new THREE.DataTexture(data, S, S); t.name = 'Creases'; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2; t.generateMipmaps = t.needsUpdate = true;
  return (made = t);
}

/* eslint-disable @typescript-eslint/no-explicit-any */
/** what folds and wear leave of a colour where the picture says so. `flat`: 0 where a hem lies */
const folded = (c: any, flat: any, lean: any): any => c.z.sub(0.17).mul(flat).mul(SHOWS.crease).mul(1.5).add(1).mul(lean.length().mul(SHOWS.steep).min(0.55).mul(flat).oneMinus()).mul(c.w.sub(0.5).mul(0.42).add(1));
/** m from the lens: folds and weave are seen from here on, and in full from there; farther off nobody would find them, and nothing is read for them */
const SEEN = { from: 12, full: 9.5 } as const;
/** a picture read only where it is seen, and `none` elsewhere. (The slopes of `st` are taken before the question: inside it they would not be known) */
const seen = (pic: THREE.Texture, st: any, none: any): any => { const dx = dFdx(st).toVar(), dy = dFdy(st).toVar(), near: any = smoothstep(SEEN.from, SEEN.full, positionView.z.negate()).toVar(); return (Fn as any)(() => { const out: any = none.toVar(); If(near.greaterThan(0), () => { out.assign((mix as any)(out, (texture(pic, st) as any).grad(dx, dy), near)); }); return out; })(); };
/** bent as a picture of slopes says; its frame comes from how the picture lies on the screen (hero/materials.ts does the same) */
function bent(N: any, st: any, slope: any): any {
  const dx = dFdx(positionView), dy = dFdy(positionView), sx: any = dFdx(st), sy: any = dFdy(st), p2 = cross(dy, N), p1 = cross(N, dx);
  const t: any = p2.mul(sx.x).add(p1.mul(sy.x)), b: any = p2.mul(sx.y).add(p1.mul(sy.y)), inv: any = inverseSqrt(max(max(dot(t, t), dot(b, b)), 1e-12));
  return normalize(t.mul(slope.x.mul(inv)).add(b.mul(slope.y.mul(inv))).add(N));
}

/** `woven`: the patterns of who wears it belong in (by day the street's own print does that, town/stitching.ts) */
export function clothed(material: THREE.Material, woven: boolean): void {
  if (!CLOTH.on) return;
  const m = material as any, base: any = m.colorNode, kind: any = attribute('mat', 'float'), cloth: any = smoothstep(1.5, 1.1, kind).toVar();
  // the hem: a dark fold where it ends, a band that is double, and a thread along it (seams.ts says how far it is). Each goes when it is thinner than a dot of the picture
  const d: any = attribute('uv1', 'vec2').x, wide: any = fwidth(d).max(1e-5), at: any = uv();
  const fold: any = smoothstep(float(0.005).add(wide), float(0), d).mul(smoothstep(0.03, 0.008, wide)), band: any = smoothstep(float(0.026).add(wide), float(0.026).sub(wide.mul(0.5)), d), line = (to: number, w: number): any => smoothstep(float(w).add(wide.mul(0.8)), float(0), d.sub(to).abs()).mul(smoothstep(0.016, 0.004, wide));
  const stitch: any = line(0.021, 0.0022), sewn: any = line(0.027, 0.004);
  let much: any = fold.mul(SHOWS.fold).oneMinus().mul(band.mul(SHOWS.band).oneMinus()).mul(sewn.mul(0.34).oneMinus()).mul(stitch.mul(0.4).add(1));
  if (!PHONE) {
    const st: any = at.mul(1.55), c: any = seen(creases(), st, /* (neither lit nor dark, nor worn) */ vec4(0.5, 0.5, 0.17, 0.5)).toVar(), /* (a hem, a band round the head and a string lie flat) */ flat: any = smoothstep(0.004, 0.045, d);
    // (the hollows are dark, the crests rubbed: what the light alone cannot show in a street of small lamps)
    const lean: any = c.xy.sub(0.5).mul(2).toVar(); much = much.mul(folded(c, flat, lean));
    if (woven) {
      const who = threads(null), own: any = uniform(who).onObjectUpdate(({ object }: { object: THREE.Object3D | null }) => object?.userData.mine?.threads ?? who), print: any = dot(seen(swatches(), at.mul(5.85), /* (as bright as the plain cloth) */ vec4(0.1)), own);
      much = much.mul(print.sub(0.1).mul(SHOWS.weave).mul(1.6).add(1));
    }
    const was: any = m.normalNode ?? normalView; m.normalNode = (mix as any)(was, bent(was, st, lean.mul(SHOWS.bend).mul(flat)), cloth).normalize();
  }
  m.colorNode = base.mul((mix as any)(float(1), much, cloth));
}
