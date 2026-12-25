// The great screens on the blank walls, and what floats before them as light, for the whole city in ONE draw. Four films of our own, drawn by the shader alone: a carp in rings of water, a bowl that steams,
// a crane before the sun, and falling bars of light. No words. Now and then a tired one stutters, and one in five dies for a while (./lanes.ts, `flicker`). They shine by themselves and light nothing.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { Fn, abs, attribute, cameraPosition, clamp, float, fract, hash, length, max, min, mix, positionWorld, sin, smoothstep, step, uniform, uv, vec2, vec3 } from '../look/tsl';
import type { Rows } from './rows';
import { SCREENS } from './by-hand';
import { flicker } from './lanes';
/** a screen's light: the ones set by hand (they come first) burn steadily, for they stand in the middle of a picture */
export const burns = (t: number, i: number): number => i < SCREENS.length ? 1 : flicker(t, i);

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any; const { cos, select, varying } = TSL as unknown as Record<string, N>;
const RAD = Math.PI / 180, FRAME = .16, /** m from which one is no longer worth a draw */ REACH = 190;
export class Screens {
  readonly mesh: THREE.Mesh; private readonly time: N = uniform(0); private readonly power: THREE.BufferAttribute; private readonly many: number; private readonly spots: readonly (readonly [number, number, number, number])[]; private readonly view = new THREE.Frustum(); private readonly turned = new THREE.Matrix4(); private readonly ball = new THREE.Sphere(); /** the first point of each screen, and one past the last: those on long arms have more */ private readonly starts: readonly number[]; private last = -1; private readonly at = new THREE.Vector3();
  constructor(rows: Rows, lit: (m: THREE.Material) => void) {
    const place: number[] = [], out: number[] = [], pages: number[] = [], own: number[] = [], index: number[] = [], starts: number[] = []; let points = 0;
    rows.screens.forEach(([x, y, z, yaw, wide, high, film, stands = 5], i) => {
      starts.push(points);
      const w = wide! / 20, h = high! / 20, c = Math.cos(yaw! * RAD), s = Math.sin(yaw! * RAD), at = (a: number, b: number, d: number): void => { place.push(x! / 10 + c * a + s * d, y! / 10 + b, z! / 10 - s * a + c * d); };
      const quad = (corners: readonly (readonly [number, number, number])[], n: readonly [number, number, number], what: number): void => { for (const [k, [a, b, d]] of corners.entries()) { at(a, b, d); out.push(c * n[0] + s * n[2], n[1], -s * n[0] + c * n[2]); pages.push(k === 1 || k === 2 ? 1 : 0, k > 1 ? 1 : 0); own.push(what, wide! / high!, i, 1); } index.push(points, points + 1, points + 2, points, points + 2, points + 3); points += 4; };
      quad([[-w, -h, .1], [w, -h, .1], [w, h, .1], [-w, h, .1]], [0, 0, 1], film!);
      // its case, and the arms it stands on the wall with
      const box = (a0: number, a1: number, b0: number, b1: number, d0: number, d1: number): void => { quad([[a0, b0, d1], [a1, b0, d1], [a1, b1, d1], [a0, b1, d1]], [0, 0, 1], -1); quad([[a1, b0, d1], [a1, b0, d0], [a1, b1, d0], [a1, b1, d1]], [1, 0, 0], -1); quad([[a0, b0, d0], [a0, b0, d1], [a0, b1, d1], [a0, b1, d0]], [-1, 0, 0], -1); quad([[a0, b1, d1], [a1, b1, d1], [a1, b1, d0], [a0, b1, d0]], [0, 1, 0], -1); quad([[a0, b0, d0], [a1, b0, d0], [a1, b0, d1], [a0, b0, d1]], [0, -1, 0], -1); };
      const F = FRAME; box(-w - F, w + F, h, h + F, -.2, .2); box(-w - F, w + F, -h - F, -h, -.2, .2); box(-w - F, -w, -h, h, -.2, .2); box(w, w + F, -h, h, -.2, .2); const arm = -stands / 10 - .1; for (const a of [-w * .6, w * .6 - .16]) if (stands < 8) box(a, a + .16, -h - F, h + F, arm, -.2); else { box(a, a + .16, -h - F, h + F, -.36, -.2); for (const b of [-h * .7, h * .7]) box(a, a + .16, b - .08, b + .08, arm, -.3); }
    });
    this.spots = rows.screens.map(([x, y, z, , wide, high]) => [x! / 10, y! / 10, z! / 10, Math.hypot(wide!, high!) / 20 + 1] as const); this.many = rows.screens.length; this.starts = [...starts, points]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(place, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(out, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(pages, 2)); this.power = new THREE.Float32BufferAttribute(own, 4); g.setAttribute('own', this.power); g.setIndex(index);
    const m = this.material(); lit(m); this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'the great screens'; this.mesh.frustumCulled = false;
  }
  private material(): THREE.Material {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: .7, metalness: 0 }); m.name = 'great screens'; const own: N = varying(attribute('own', 'vec4')), t: N = this.time, isScreen: N = step(-.5, own.x);
    const film: N = Fn(() => {
      const id: N = own.z.add(.01), u: N = uv(), slow: N = t.add(id.mul(13.7)), p: N = u.sub(.5).mul(vec2(max(own.y, 1), max(float(1).div(own.y), 1))).toVar(), r: N = length(p).toVar(), aa: N = float(.012);
      const disc = (q: N, R: N | number): N => smoothstep(aa, aa.negate(), length(q).sub(R)), band = (d: N, w: number): N => smoothstep(w, w * .4, abs(d));
      // the carp: it swims round, its body bends as it goes, over rings that spread
      const w: N = slow.mul(.42), centre: N = vec2(cos(w), sin(w.mul(1.0))).mul(.22), d: N = p.sub(centre), tx: N = vec2(sin(w).negate(), cos(w)), along: N = d.dot(tx), across: N = d.dot(vec2(tx.y.negate(), tx.x)).add(sin(along.mul(9).add(slow.mul(3.2))).mul(.028).mul(smoothstep(.12, -.3, along))), wide: N = smoothstep(.2, .1, along).mul(smoothstep(-.24, .02, along)).mul(.075).add(smoothstep(-.15, -.3, along).mul(.07)), body: N = smoothstep(aa, aa.negate(), abs(across).sub(wide)).mul(step(along, .2)).mul(step(-.31, along)), scales: N = step(.55, fract(along.mul(24).add(step(.5, fract(across.mul(22))).mul(.5)))).mul(.35).add(.65);
      const rings: N = band(fract(r.mul(4.5).sub(slow.mul(.35))).sub(.5), .16).mul(smoothstep(.75, .1, r)), carp: N = mix(vec3(.007, .085, .145).add(vec3(.035, .46, .54).mul(rings)), mix(vec3(1.5, .16, .03), vec3(1.6, 1.25, .9), smoothstep(.02, .05, sin(along.mul(31)).mul(.05).add(across))).mul(scales), body);
      // the bowl: red with a pale rim, noodles over it, steam in three strands
      const q: N = p.add(vec2(0, .16)), bowl: N = disc(q.sub(vec2(0, .05)), .27).mul(step(q.y, .05)), rim: N = band(q.y.sub(.055), .02).mul(step(abs(q.x), .285)), strand = (x: number, s: number): N => band(q.x.sub(x).sub(sin(q.y.mul(11).sub(slow.mul(1.7)).add(s)).mul(.032)), .035).mul(smoothstep(.07, .16, q.y)).mul(smoothstep(.52, .2, q.y)), steam: N = strand(-.11, 0).add(strand(.01, 2.1)).add(strand(.13, 4.2)), stick: N = band(q.x.mul(.55).sub(q.y).add(.17), .016).mul(step(.06, q.y)).mul(step(q.x, .36)), rays: N = step(.5, fract((TSL.atan as N)(p.y, p.x).mul(12 / (2 * Math.PI)).add(slow.mul(.04))));
      const soup: N = mix(mix(vec3(.16, .035, .004), vec3(.42, .13, .012), rays), vec3(1.2, .05, .03), bowl).add(vec3(1.5, 1.2, .8).mul(rim.add(steam.mul(.55)))).add(vec3(1.1, .75, .25).mul(stick));
      // the crane that crosses a red sun, its wings going
      const sun: N = disc(p.sub(vec2(.02, .06)), .26), flies: N = fract(slow.mul(.055)).mul(1.5).sub(.75), b: N = p.sub(vec2(flies, sin(slow.mul(.6)).mul(.05).add(.05))), flap: N = sin(slow.mul(2.6)).mul(.55), arm: N = abs(b.x), wing: N = smoothstep(aa, aa.negate(), abs(b.y.sub(arm.mul(flap).mul(smoothstep(0, .2, arm)))).sub(smoothstep(.24, 0, arm).mul(.035))).mul(step(arm, .24)), neck: N = band(b.y.sub(b.x.mul(.12)), .014).mul(step(0, b.x)).mul(step(b.x, .2)), hills: N = smoothstep(aa, aa.negate(), p.y.add(.3).sub(sin(p.x.mul(7).add(1)).mul(.05)).sub(sin(p.x.mul(17)).mul(.015)));
      const crane: N = mix(mix(mix(mix(vec3(.02, .05, .12), vec3(.2, .06, .1), smoothstep(.4, -.4, p.y)), vec3(1.7, .16, .05), sun), vec3(.006, .012, .02), hills), vec3(1.5, 1.5, 1.4), min(wing.add(neck), 1));
      // bars of light that rise and fall in columns
      const col: N = u.x.mul(own.y.mul(9).max(6)).floor(), falls: N = fract(hash(col.add(id.mul(31))).add(slow.mul(hash(col.add(7)).mul(.14).add(.06)))), len: N = hash(col.add(19)).mul(.45).add(.2), tail: N = fract(u.y.add(falls)), bar: N = smoothstep(len, 0, tail).mul(step(tail, len)).mul(step(.16, fract(u.x.mul(own.y.mul(9).max(6))))), bars: N = mix(vec3(.05, .9, .75), vec3(1.3, .12, .5), hash(col.add(3))).mul(bar).add(vec3(.01, .008, .03));
      const is = (k: number): N => step(abs(own.x.sub(k)), .5), all: N = carp.mul(is(0)).add(soup.mul(is(1))).add(crane.mul(is(2))).add(bars.mul(is(3)));
      // (rows of lamps, seen only from near, and a band that runs up it)
      const near: N = smoothstep(38, 12, positionWorld.distance(cameraPosition)), rows: N = mix(1, sin(u.y.mul(520).div(max(own.y, 1))).mul(.22).add(.78), near), runs: N = smoothstep(.06, 0, abs(fract(u.y.sub(t.mul(.09)).add(id.mul(.3))).sub(.5))).mul(.12).add(1), edge: N = smoothstep(0, .02, u.x).mul(smoothstep(1, .98, u.x)).mul(smoothstep(0, .02, u.y)).mul(smoothstep(1, .98, u.y));
      return select(isScreen.greaterThan(.5), clamp(all.mul(step(.5, own.x).mul(.15).add(.85)), 0, 3).mul(rows).mul(runs).mul(edge).mul(own.w).mul(1.5), vec3(0));
    })(); m.colorNode = mix(vec3(.05, .052, .058), vec3(.012), isScreen); /* (as metal it throws nearly nothing back: a street lamp close by laid a brown veil over the film) */ m.metalnessNode = isScreen; m.emissiveNode = film; return m;
  }
  /** once a picture */
  draw(t: number, /** 0 to 1: the city's power */ power: number, camera: THREE.PerspectiveCamera): void {
    // (no draw at all where none is in the picture)
    this.view.setFromProjectionMatrix(this.turned.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem); const eye = camera.position;
    this.mesh.visible = this.spots.some(([x, y, z, r]) => Math.hypot(x - eye.x, y - eye.y, z - eye.z) < REACH + r && this.view.intersectsSphere(this.ball.set(this.at.set(x, y, z), r))); if (!this.mesh.visible) return;
    this.time.value = t % 3600; const now = Math.floor(t * 15); if (now === this.last) return; this.last = now; let changed = false; const all = this.power.array as Float32Array;
    for (let i = 0; i < this.many; i++) { const p = Math.fround(burns(t, i) * power), from = this.starts[i]!; if (all[from * 4 + 3] === p) continue; changed = true; for (let k = from; k < this.starts[i + 1]!; k++) all[k * 4 + 3] = p; } if (changed) this.power.needsUpdate = true;
  }
  dispose(): void { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
