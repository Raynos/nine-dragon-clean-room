// Tarpaulins and awnings of the whole city: a sheet from a rule, and the one material they all wear. Each has its own dye (the colour of its place in Layers); the creases, stains, bleached
// and black parts come from the pictures the market's awnings have on the chip already (look/green/leaf-material.ts, awningSheets), so they cost no download.
import * as THREE from 'three/webgpu';
import { abs, attribute, normalWorldGeometry, cameraPosition, float, mix, normalMap, positionLocal, positionWorld, screenCoordinate, sin, smoothstep, step, select, texture, time, uniformArray, uv, varyingProperty, vec2, vec3, fract, fwidth, dFdx, dFdy, dot, clamp, max, frontFacing } from 'three/tsl';
import type { Paint, Shape, V3 } from '../look/parts/shape';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

/** What lies under a stall's lamp wears this material too, for only here does a thing glow in its own dye. `hue`: a colour of its own beside the thing's dye, 0 to 2 times that; `lamp`: 0 to 1, how much of
 *  the thing's own lamp falls on it; `is`: cloth, or smooth goods, without creases; `screen`: 0 to 1, light of its own, lamp or no lamp */
export interface Lit { hue?: readonly [number, number, number]; lamp?: number; is?: 'cloth' | 'goods'; screen?: number; /** 0 to 1, how little of the city's dirt is on it: washing */ clean?: number; /** 1: this is the lamp itself */ bulb?: number; /** cloth that hangs behind the lamp, its outer side the front: the side towards it is as bright as a shop's window, the other dark */ inner?: boolean; /** cloth in broad stripes, its dye and faded cream. 'some': only with about half of the dyes */ striped?: boolean | 'some'; /** goods with no share in their trade's colour */ plain?: boolean }
/** `shade`: 0 in the deepest fold to 1; `wet`: 0 to 1, where rain stands or drips; `pale`: 1 on a light stripe; `loose`: how far the wind moves it, 0 where it is tied */
export interface Dot { at: V3; u: number; v: number; shade?: number; wet?: number; pale?: number; loose?: number; lamp?: number }
/** a sheet that is seen from both sides. u and v of a dot are metres on the cloth */
export class Cloth {
  private readonly p: number[] = []; private readonly t: number[] = []; private readonly c: number[] = []; private readonly i: number[] = []; private readonly k: number[] = []; private readonly h: number[] = [];
  /** how all that comes from now on is lit */ lit: Lit = {};
  point(d: Dot): number { const { hue = [1, 1, 1], lamp = 0, is = 'cloth', screen = 0, clean = 0, bulb = 0, plain = false, inner = false, striped = false } = this.lit; this.p.push(...d.at); this.t.push(d.u, d.v); this.c.push((d.shade ?? 1) * 255, (d.wet ?? 0) * 255, (d.pale ?? (plain ? 1 : 0)) * 255, (d.loose ?? 0) * 255); this.k.push((d.lamp ?? lamp) * 255, is === 'goods' ? 255 : 0, (striped === 'some' ? .5 : striped ? 1 : screen) * 255, clean * 255); this.h.push(...hue.map((v) => Math.sqrt(Math.max(0, v) / 2) * 255), (inner ? 1 : bulb) * 255); return this.p.length / 3 - 1; }
  tri(a: number, b: number, c: number): void { this.i.push(a, b, c); }
  /** a box without its underside, each side a little darker or lighter as its light falls */
  box([x0, y0, z0]: V3, [x1, y1, z1]: V3, shade = 1, wet = 0): void {
    const side = (a: V3, b: V3, c: V3, d: V3, k: number): void => { const [p, q, r, s] = [a, b, c, d].map((at) => this.point({ at, u: 0, v: 0, shade: shade * k, wet })) as [number, number, number, number]; this.tri(p, q, r); this.tri(p, r, s); };
    side([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 1); side([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], .7); side([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], .7); side([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], .55); side([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], .55);
  }
  /** corners of a lump */ sides = 5;
  /** a lump, round or flat or long, its lower side left out. `lies`: so far it is turned, in radians */
  lump([x, y, z]: V3, [rx, ry, rz]: V3, shade: number, turn: number, wet = .3, lies = 0): void { const co = Math.cos(lies), si = Math.sin(lies);
    const up = this.point({ at: [x, y + ry, z], u: 0, v: 0, shade, wet }), ring = [[.74, .62, .92], [1, -.1, .5]].map(([k, h, d]) => Array.from({ length: this.sides }, (_, i) => { const a = (i + turn) / this.sides * 6.283; const px = Math.cos(a) * rx * k!, pz = Math.sin(a) * rz * k!; return this.point({ at: [x + px * co + pz * si, y + ry * h!, z + pz * co - px * si], u: 0, v: 0, shade: shade * d!, wet }); }));
    for (let i = 0; i < this.sides; i++) { const j = (i + 1) % this.sides; this.tri(up, ring[0]![j]!, ring[0]![i]!); this.tri(ring[0]![i]!, ring[0]![j]!, ring[1]![j]!); this.tri(ring[0]![i]!, ring[1]![j]!, ring[1]![i]!); }
  }
  /** Poles, tables and crates that are drawn in this material too, in their own colours: so a whole stall is one draw where nobody stands right beside it */
  takes(g: THREE.BufferGeometry, mean: (scan: number) => readonly number[]): void {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), c = g.getAttribute('aTint').array, s = g.getAttribute('aSurf').array, from = this.p.length / 3;
    for (let k = 0; k < p.count; k++) { const of = mean(s[k * 4]!); this.lit = { is: 'goods', hue: [0, 1, 2].map((i) => c[k * 4 + i]! / 127.5 * of[i]!) as unknown as V3 }; this.point({ at: [p.getX(k), p.getY(k), p.getZ(k)], u: 0, v: 0, shade: .75 + .25 * n.getY(k), pale: 1 }); }
    for (const k of g.index!.array) this.i.push(from + k);
  }
  /** another one's sheets and pieces */ adds(o: Cloth): void { const from = this.p.length / 3; for (const k of ['p', 't', 'c', 'k', 'h'] as const) for (const v of o[k]) this[k].push(v); for (const k of o.i) this.i.push(from + k); }
  /** all of it, so far along z */ moves(z: number): void { if (z) for (let i = 2; i < this.p.length; i += 3) this.p[i]! += z; }
  /** all of it so much larger, seen from `at` */ grows(k: number, at: V3): void { for (let i = 0; i < this.p.length; i++) this.p[i] = at[i % 3]! + (this.p[i]! - at[i % 3]!) * k; }
  get triangles(): number { return this.i.length / 3; }
  sheet(nu: number, nv: number, rule: (u: number, v: number) => Dot): void {
    const from = this.p.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) this.point(rule(i / nu, j / nv));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = from + j * (nu + 1) + i, b = a + 1, e = a + nu + 1, f = e + 1; this.i.push(a, e, f, a, f, b); }
  }
  /** the same into a Shape, for a house front (src/fronts): both sides, in one paint, its pale stripes in another */
  into(s: Shape, dye: Paint, pale: Paint = dye): void {
    const g = this.build(), n = g.getAttribute("normal"); for (const side of [1, -1]) { const at = Array.from({ length: n.count }, (_, k) => s.point([this.p[k * 3]!, this.p[k * 3 + 1]! - (side < 0 ? .003 : 0), this.p[k * 3 + 2]!], [n.getX(k) * side, n.getY(k) * side, n.getZ(k) * side], this.t[k * 2]!, this.t[k * 2 + 1]!, this.c[k * 4 + 2]! > 128 ? pale : dye));
      for (let i = 0; i < this.i.length; i += 3) { const [a, b, c] = [at[this.i[i]!]!, at[this.i[i + 1]!]!, at[this.i[i + 2]!]!]; if (side > 0) s.tri(a, b, c); else s.tri(a, c, b); } } g.dispose();
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2));
    const bytes = (name: string, of: number[]): void => { g.setAttribute(name, new THREE.BufferAttribute(Uint8Array.from(of, (v) => Math.min(255, Math.max(0, Math.round(v)))), 4, true)); }; bytes('aCloth', this.c); bytes('aLit', this.k); bytes('aHue', this.h); g.setIndex(this.i); g.computeVertexNormals(); return g;
  }
}
/** the mean of wear.webp (linear), as tools/look/green/wear.py says it; and of the plain tarpaulin among the painted cloths (awnings.webp, its last quarter) */
const WEAR = [.507, .406, .307] as const, TARP = [.117, .174, .146] as const;
/** a stall's lamp, and how bright what lies under it is */
export const LAMP = [1, .62, .3] as const; const GOODS = 3, BELOW = 1.8, ABOVE = .08, HANGS = 1.5, INNER = 6.8, /** a tent whose lamp hangs close to its canvas, from outside: its walls, its roof */ OUTSIDE = 3.4, OVER = 1.1, SCREEN = 5, BULB = 9, /** m, a stripe */ STRIPE = .3;
/** What a thing's place says in its fourth number: how strong its own lamp is (0 to 1.5; 0, it has none), and which of `trades` its goods have their colour from (0: they wear its dye) */
export const says = (burns: number, trade = 0): number => trade * 2 + .25 + burns;
/** as strong as this a lamp hangs close to the canvas, and one sees it through the walls and the roof from outside too */ export const THROUGH = 1.4;
/** a dye in 256 steps of its root: what `Near` can write down at a corner, so that a thing keeps its stains when it changes its form */
export const stepped = (v: number): number => (Math.round(Math.sqrt(Math.min(1, Math.max(0, v))) * 255) / 255) ** 2;
/** Whatever wears this vanishes, dot by dot, from 1.4 m before the lens on. Its shade stays */
export function givesWay(m: THREE.MeshStandardNodeMaterial): void { const grain: N = fract(float(52.9829189).mul(fract(dot((screenCoordinate as N).xy.floor(), vec2(.06711056, .00583715))))); m.maskNode = smoothstep(.7, 1.4, cameraPosition.distance(positionWorld)).greaterThan(grain.mul(.98).add(.01)); m.maskShadowNode = float(1).greaterThan(0); }
/** `burns`: the share of their strength with which lamps are seen at this hour. `trades`: the goods' colours. `near`: for `Near`, where each corner has its colour in `aOwn` and none has a place */
export function clothSkin(sheets: { paint: THREE.Texture; creases: THREE.Texture; wear: THREE.Texture }, burns: THREE.Node, trades: readonly (readonly [number, number, number])[], near = false): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, metalness: 0 }), how: N = attribute('aCloth', 'vec4'), lit: N = attribute('aLit', 'vec4'), said: N = attribute('aHue', 'vec4'), st: N = uv(), w: N = positionWorld, goods: N = step(.5, lit.y), clean: N = lit.w; m.name = near ? 'tarpaulins near by' : 'tarpaulins';
  // whose colour: its own dye, its trade's, or none but the corner's (`plain`: poles and boards). Hues are written down as roots, for a dark green has to be told from black
  const hue: N = said.rgb.mul(said.rgb).mul(2), plain: N = goods.mul(step(.5, how.z)), its: N = near ? attribute('aOwn', 'vec4') : varyingProperty('vec4', 'vBatchColor'), root: N = near ? its.rgb : (its.rgb as N).max(0).sqrt(), dyed: N = near ? root.mul(root) : its.rgb, index: N = its.w.div(2).floor(), said4: N = near ? its.w.mul(2) : its.w.sub(index.mul(2)).sub(.25), close: N = step(THROUGH - .1, said4), burn: N = said4.min(1.2);
  const sold: N = near ? dyed : select(index.greaterThan(.5), (uniformArray(trades.map((t) => new THREE.Vector3(...t)), 'vec3') as N).element(index.sub(1).max(0).toInt()), dyed), one: N = dot(root.mul(255).add(.5).floor(), vec3(.377, .913, .531)), striped: N = max(step(.75, lit.z), step(.25, lit.z).mul(step(.5, fract(one.mul(1.9))))).mul(goods.oneMinus()), edge: N = fwidth(st.x).div(STRIPE).max(.02), band: N = abs(fract(st.x.div(STRIPE * 2)).mul(2).sub(1)).mul(1), cream: N = smoothstep(float(.5).sub(edge), float(.5).add(edge), band).mul(striped);
  const dye: N = mix(mix(mix(dyed, sold, goods), vec3(1), plain), vec3(.5, .46, .39), cream).mul(hue);
  const own: N = vec2(fract(one), fract(one.mul(1.618)));
  // The city's one old canvas (look/green/awning.ts, canvas.ts): the painted tarpaulin in the thing's own dye, its creases every 2 m, its stains and patches from the sheet of wear, sewn out of
  // lengths of cloth 1.3 m wide, no two quite of one age. No two things lie on the same part of the sheets
  const fold2 = (v: N): N => abs(fract(v).mul(2).sub(1)), bolt: N = st.x.div(1.3).add(own.x), seam: N = abs(fract(bolt).sub(.5)).sub(.5).abs().mul(1.3), wide: N = fwidth(st.x).max(.008), stitch: N = smoothstep(wide, wide.mul(2.2), seam).oneMinus().mul(smoothstep(.03, .12, wide).oneMinus()), age: N = fract(bolt.floor().mul(.618).add(own.y)).mul(.26).add(.87);
  const paint: N = (texture(sheets.paint, vec2(fold2(st.x.div(7.8).add(own.x)).mul(.47).add(.515), float(1).sub(fold2(st.y.div(6.2).add(own.y)).mul(.31).add(.51)))) as N).rgb.div(vec3(...TARP)), crease: N = texture(sheets.creases, st.mul(.5).add(own));
  // (each length of cloth has its own part of the sheet, and none reaches over the sheet's edge, behind which it is mirrored: two stains face to face look like a blot)
  const part: N = fract(sin(vec2(bolt.floor().mul(12.99).add(own.y.mul(78.2)), bolt.floor().mul(39.35).add(own.x.mul(11.1)))).mul(4375.85)), lump: N = vec2(w.x.add(w.y.mul(.7)), w.z.add(w.y.mul(.7))).mul(1.7).add(own), flat: N = st.mul(vec2(.24, .3));
  const aged: N = (texture(sheets.wear, mix(vec2(fract(bolt).mul(.312).add(part.x.mul(.65)).add(.02), abs(flat.y).add(part.y.mul(.2)).add(.02)), lump, goods)) as N).grad(mix(dFdx(flat), dFdx(lump), goods), mix(dFdy(flat), dFdy(lump), goods)), grey: N = dot(aged.rgb, vec3(.3, .59, .11)), sewn: N = smoothstep(.75, .85, aged.a).mul(goods.oneMinus()).mul(clean.oneMinus());
  const stain: N = clamp(aged.rgb.div(vec3(...WEAR)), .2, 1.2), /* (its threads and scratches are for a dark dye: on a pale one they glitter) */ woven: N = mix(vec3(1), clamp(mix(vec3(dot(paint, vec3(.3, .59, .11))), paint, .35), .5, 1.5), mix(float(.75), float(.25), smoothstep(.08, .4, dot(dye, vec3(.3, .59, .11))))), worn: N = mix(vec3(.6, .57, .53), vec3(1.05), smoothstep(.02, .5, crease.b));
  const cloth: N = mix(vec3(1), stain.mul(woven).mul(age), clean.mul(.75).oneMinus().mul(.8)).mul(mix(vec3(1), worn, .8)).mul(stitch.mul(.45).oneMinus()), rubbed: N = mix(vec3(1), stain, .5), wet: N = mix(how.y.mul(smoothstep(.25, .6, grey.oneMinus().add(how.y.mul(.35)))), how.y, goods);
  const own0: N = mix(mix(dye, vec3(.3, .26, .2).mul(dot(dye, vec3(.6)).add(.35)), sewn.mul(.6)).mul(cloth), dye.mul(rubbed), goods).mul(how.x).mul(mix(float(1), float(1.75), how.z.mul(goods.oneMinus()))); const paid: N = own0.mul(mix(float(1), float(.42), wet.mul(goods.oneMinus()))); /* (three multiplies a colour of a BatchedMesh by its place's own, which is in it already: twice the dye is near black) */ m.colorNode = near ? paid : paid.div((its.rgb as N).max(.002));
  // From below one sees the lamp through the cloth's threads, from above next to nothing of it. What hangs upright shows it at its hem, lit alike on both sides
  const below: N = step(cameraPosition.y, w.y), lies: N = smoothstep(.35, .7, abs(normalWorldGeometry.y)), /* (from across the gorge a stall is a few dots wide: there its mouth shines more, or nothing is left of it) */ away: N = smoothstep(15, 60, cameraPosition.distance(w)).mul(.4).add(1);
  const inner: N = said.w.mul(goods.oneMinus()), hangs: N = mix(float(HANGS), (frontFacing as N).select(mix(float(.12), float(OUTSIDE), close), away.mul(INNER)), inner), through: N = mix(mix(hangs, mix(mix(float(ABOVE), float(OVER), close), float(BELOW), below), lies), away.mul(GOODS), goods), least: N = mix(mix(vec3(.05, .04, .03), vec3(.19, .15, .1).mul(stain), inner), vec3(.02), goods);
  // A lit tent from outside: brightest where its lamp hangs, and dark before it whoever is inside. Soft, for they stand half a metre from the cloth, and never quite still
  const outside: N = (frontFacing as N).select(float(1), float(0)).mul(inner).mul(close), spot: N = mix(lit.x, lit.x.mul(lit.x).mul(.94).add(.06), outside);
  const body = (x: N, top: number, wide: number): N => { const dx: N = abs(st.x.sub(x)), dy: N = st.y.sub(top), head: N = smoothstep(.08, .18, vec2(dx, dy.mul(.82)).length()).oneMinus(), trunk: N = smoothstep(-.05, .07, dx.sub(smoothstep(.08, .42, dy).mul(wide))).oneMinus().mul(smoothstep(.1, .22, dy)); return max(head, trunk); };
  const sways: N = sin(time.mul(.6).add(own.x.mul(40))).mul(.05), at0: N = own.x.mul(.75).add(1.05).add(sways), second: N = body(float(2.6).sub(at0).add(sways.mul(1.7)), 1.34, .21).mul(step(.5, own.y)), stands: N = max(body(at0, 1.08, .23), second).mul(outside).mul(.72).oneMinus();
  m.emissiveNode = own0.add(least).mul(vec3(...LAMP)).mul(spot).mul(stands).mul(burn).mul(through).add(own0.mul(lit.z).mul(goods).mul(burn).mul(SCREEN)).add(vec3(...LAMP).mul(said.w).mul(goods).mul(burn).mul(BULB)).mul(burns as N);
  m.roughnessNode = mix(mix(float(.86), float(.34), wet), mix(float(.7), float(.22), how.y), goods); m.normalNode = (normalMap as N)(vec3(mix(mix(vec2(.5), crease.rg, clean.mul(.6).oneMinus()), vec2(.5), goods), 1), vec2(.6));
  // What the lens goes into gives way, as the city's awnings do (look/green/leaf-material.ts): it stands before a stall as often as he does. Its shade stays
  if (near) givesWay(m);
  const at: N = positionLocal, slow: N = sin(time.mul(1.4).add(at.x.mul(.9)).add(at.z.mul(.7))), quick: N = sin(time.mul(4.3).add(at.y.mul(3)).add(at.x.mul(2.1))); m.positionNode = at.add(vec3(.6, .25, .5).mul(slow.mul(.05).add(quick.mul(.018))).mul(how.w));
  return m;
}
