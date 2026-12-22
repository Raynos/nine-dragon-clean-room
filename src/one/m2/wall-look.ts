// How two things of the climb look: the washing he cuts loose to hide behind, and the torches that search the wall. When and where they hide or find
// him is the rules' own (src/kit/torches.ts); nothing here changes that. Each is two draws, and neither casts a real light.
import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, clamp, cos, cross, dot, exp, float, floor, fract, frontFacing, length, mix, normalView, normalize, positionGeometry, positionLocal, positionView, positionWorld, sin, smoothstep, step, transformNormalToView, uniform, varying, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Vec } from '../../core/hook';
import type { Line } from '../../kit/torches';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
/** a cloth and what is printed on it (linear): 0 plain with a hem, 1 stripes, 2 checks, 3 dots */
const CLOTHS: readonly (readonly [cloth: readonly number[], print: readonly number[], kind: number])[] = [
  [[.6, .56, .47], [.36, .07, .05], 0], [[.52, .5, .46], [.05, .13, .3], 1], [[.55, .3, .27], [.62, .54, .42], 3], [[.3, .4, .42], [.62, .6, .52], 2], [[.6, .49, .27], [.4, .14, .05], 1], [[.5, .53, .5], [.08, .26, .2], 2],
];
const SAG = .035;

/** One line of bed sheets. `open`: .28 while they hang gathered, 1 when he has cut them loose, 0 when they are gone. `torch`: the one that shines on them. `thick`: 1 is solid cloth;
 *  0.2 lets one see him, while they hang between him and the lens */
export function washing(line: Line): { group: THREE.Group; draw(dt: number, open: number, t: number, torch?: { from: Readonly<Vec>; to: Readonly<Vec>; half: number }, thick?: number): void } {
  const { a, b, drop } = line, W = b.x - a.x, n = Math.max(3, Math.round(W / 1.4)), NU = 18, NV = 12, own: number[] = [], where: number[] = [], dye: number[] = [], print: number[] = [], index: number[] = [];
  for (let i = 0; i < n; i++) {
    // they lap over each other by a hand, so that no light comes between two of them
    const x0 = Math.max(0, (W / n) * i - .07), x1 = Math.min(W, (W / n) * (i + 1) + .07), seed = fractOf(i * .618 + a.y * .37), [c, p, kind] = CLOTHS[(i * 5 + Math.round(a.y)) % CLOTHS.length]!, from = where.length / 3;
    for (let v = 0; v <= NV; v++) for (let u = 0; u <= NU; u++) { where.push(x0 + ((x1 - x0) * u) / NU, v / NV, i % 2 ? .012 : -.012); own.push(u / NU, x1 - x0, seed, kind); dye.push(...c); print.push(...p); }
    for (let v = 0; v < NV; v++) for (let u = 0; u < NU; u++) { const q = from + v * (NU + 1) + u; index.push(q, q + NU + 1, q + 1, q + 1, q + NU + 1, q + NU + 2); }
  }
  const geo = new THREE.BufferGeometry(); for (const [name, all, size] of [['position', where, 3], ['aOwn', own, 4], ['aDye', dye, 3], ['aPrint', print, 3]] as const) geo.setAttribute(name, new THREE.Float32BufferAttribute(all, size)); geo.setIndex(index);
  const hangs = uniform(drop * .28), time = uniform(0), mine: N = attribute('aOwn', 'vec4'), seed: N = mine.z, loose: N = clamp(hangs.div(drop), 0, 1), /* (as it was cut: positionLocal is moved already when the colours ask) */ at: N = positionGeometry;
  /** where a point of the cloth is: gathered it hangs in swags and deep folds, let go it falls smooth and moves in the wind. Never shorter than the rules say */
  const lies = (x: N, v: N, u: N): N => {
    const swag: N = sin(u.mul(Math.PI)).abs(), long: N = mix(swag.mul(.55).add(.62), seed.mul(.05).add(1.01).add(sin(u.mul(5).add(seed.mul(9))).mul(.008)), loose);
    const folds: N = sin(u.mul(mix(float(34), float(21), loose)).add(seed.mul(17)).add(v.mul(1.4))).mul(mix(float(.075), float(.036), loose)).add(sin(u.mul(9).add(seed.mul(31)).sub(v.mul(2))).mul(.03)).mul(smoothstep(0, .16, v));
    const wind: N = sin(time.mul(1.7).add(seed.mul(8)).add(x.mul(.7))).mul(.6).add(sin(time.mul(3.9).add(x.mul(2.3)).sub(v.mul(3))).mul(.22)).mul(v.mul(v)).mul(.17).mul(loose.mul(.8).add(.2));
    const s: N = x.div(W).mul(2).sub(1); return vec3(x, v.mul(hangs).mul(long).negate().sub(float(1).sub(s.mul(s)).mul(SAG)), folds.add(wind).add(at.z));
  };
  const u: N = mine.x, x: N = at.x, v: N = at.y, here: N = lies(x, v, u), E = .012, side: N = lies(x.add(mine.y.mul(E)), v, u.add(E)).sub(here), down: N = lies(x, v.add(E), u).sub(here);
  const cloth = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: .92, metalness: 0, transparent: true, depthWrite: true, forceSinglePass: true }), solid = uniform(1); cloth.opacityNode = solid; cloth.name = 'cut washing'; cloth.positionNode = here;
  cloth.normalNode = transformNormalToView(normalize(varying(normalize(cross(down, side))) as N)).mul(float(frontFacing as N).mul(2).sub(1));
  const U: N = varying(u) as N, V: N = varying(v) as N, S: N = varying(seed) as N, kind: N = varying(mine.w) as N, X: N = U.mul(varying(mine.y) as N), Y: N = V.mul(drop), near = (k: number): N => step(kind.sub(k).abs(), .3);
  const stripe: N = smoothstep(.42, .46, fract(X.mul(5.2))).mul(float(1).sub(smoothstep(.76, .8, fract(X.mul(5.2))))), band = (q: N): N => step(.5, fract(q.mul(3.4))), check: N = band(X).add(band(Y)).mul(.5);
  const cell: N = vec3(X.mul(4.4), Y.mul(4.4).add(step(.5, fract(floor(X.mul(4.4)).mul(.5))).mul(.5)), 0), dots: N = float(1).sub(smoothstep(.2, .25, length(vec3(fract(cell.x).sub(.5), fract(cell.y).sub(.5), 0))));
  const hem: N = float(1).sub(smoothstep(.05, .06, mine2(U, X, varying(mine.y) as N))).add(step(.972, V)).clamp(0, 1), worn: N = near(0).mul(hem).add(near(1).mul(stripe)).add(near(2).mul(check)).add(near(3).mul(dots));
  // the hollows are darker, the top has dried, and the lower end is grey from the air of the street
  const hollow: N = sin(U.mul(21).add(S.mul(17)).add(V.mul(1.4))).mul(.11).add(.92); cloth.colorNode = mix(varying(attribute('aDye', 'vec3')) as N, varying(attribute('aPrint', 'vec3')) as N, worn.mul(.86)).mul(hollow).mul(mix(float(1), float(.72), V.mul(V)));
  // a torch on it: the round shows on the cloth and through it, for he is behind
  const lampAt = uniform(new THREE.Vector3()), lampTo = uniform(new THREE.Vector3(0, 0, -1)), wide = uniform(0), off: N = (positionWorld as N).sub(lampAt), deep: N = dot(off, lampTo), from: N = length(off.sub(vec3(lampTo as N).mul(deep))).div(deep.max(.1).mul(wide.max(.001)));
  cloth.emissiveNode = vec3(cloth.colorNode as N).mul(vec3(1, .74, .42)).mul(float(1).sub(smoothstep(.93, 1.1, from))).mul(exp(from.mul(from).mul(-1.6)).mul(.9).add(.55)).mul(step(.0005, wide));
  const sheets = new THREE.Mesh(geo, cloth); sheets.position.set(a.x, a.y, a.z); sheets.castShadow = sheets.receiveShadow = true; sheets.frustumCulled = false; sheets.renderOrder = 3; /* (after the torch's round and haze, which are to be seen through it) */

  // the line itself, and two pegs to a sheet
  const sag = (q: number): number => -SAG * (1 - (2 * q / W - 1) ** 2), painted = (g: THREE.BufferGeometry, c: readonly number[]): THREE.BufferGeometry => { const p = g.index ? g.toNonIndexed() : g, k = p.attributes.position.count; p.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: k }, () => c).flat(), 3)); p.deleteAttribute('uv'); return p; };
  const parts = [painted(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new THREE.Vector3((W * i) / 8, sag((W * i) / 8), 0))), 24, .009, 5), [.12, .1, .07])];
  for (let i = 0; i < n; i++) for (const e of [.14, .86]) { const q = (W / n) * (i + e); parts.push(painted(new THREE.BoxGeometry(.016, .085, .035).rotateZ((e - .5) * .2).translate(q, sag(q) - .018, 0), i % 2 ? [.5, .36, .18] : [.1, .28, .42])); }
  const rope = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: .8 })); rope.position.copy(sheets.position);
  const group = new THREE.Group(); group.name = 'washing he cuts'; group.add(sheets, rope);
  return { group, draw(dt, open, t, torch, thick = 1) { solid.value = thick; wide.value = torch ? Math.tan(torch.half) : 0; if (torch) { const { from: f, to } = torch; lampAt.value.set(f.x, f.y, f.z); lampTo.value.set(to.x - f.x, to.y - f.y, to.z - f.z).normalize(); } hangs.value += (drop * open - hangs.value) * (1 - Math.exp(-6 * dt)); time.value = t; sheets.visible = hangs.value > .05; } };
}
const fractOf = (q: number): number => q - Math.floor(q);
/** m from the nearer side of a sheet */
const mine2 = (u: N, x: N, wide: N): N => mix(x, wide.sub(x), step(.5, u));

/** A torch's light in the haze and on the wall. `half`: half its angle (rad). Its bright round is as wide as the rules see: only the fade goes past it */
export function beam(half: number): { group: THREE.Group; draw(from: Readonly<Vec>, to: Readonly<Vec>): void } {
  const wide = Math.tan(half), along: N = varying(positionLocal.z) as N, seen: N = dot(normalize(normalView as N), normalize(positionView as N)).abs();
  // strongest at the torch and thin where it arrives; soft at its sides, as light in mist is; and gone where the lens is in it
  const haze = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }); haze.name = 'torch haze';
  haze.colorNode = vec3(1, .66, .33); haze.opacityNode = seen.mul(seen).mul(exp(along.mul(-3.4)).mul(.24).add(.012)).mul(float(1).sub(smoothstep(.45, .86, along))).mul(smoothstep(1, 6, length((positionWorld as N).sub(cameraPosition))));
  // on the wall it brightens what is there, so its stains and pipes stay to be seen
  const round = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); round.name = 'torch round';
  const r: N = length(varying(positionLocal) as N), rings: N = cos(r.mul(19)).mul(.08).add(1).add(exp(r.mul(r).mul(-5)).mul(.5)); round.colorNode = vec3(5.2, 4, 2.5).mul(rings).mul(float(1).sub(smoothstep(.93, 1.12, r)));
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(wide, .003, 1, 40, 1, true).translate(0, .5, 0).rotateX(Math.PI / 2), haze), spot = new THREE.Mesh(new THREE.CircleGeometry(1.13, 48), round), group = new THREE.Group(); group.name = 'torch beam'; group.add(cone, spot); spot.renderOrder = 1; cone.renderOrder = 2;
  // (the round stands before the pipes, which are 15 cm deep, or they would be black in it)
  return { group, draw(from, to) { const d = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z); cone.position.set(from.x, from.y, from.z); cone.lookAt(to.x, to.y, to.z); cone.scale.setScalar(d); spot.position.set(to.x, to.y, to.z + .2); spot.scale.setScalar(wide * d); } };
}
