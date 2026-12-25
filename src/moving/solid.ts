// Draws everything that moves and is solid in ONE draw: each piece of 32 triangles (./forms.ts) that is to be seen is one instance, and its points are read out of a picture of numbers by the shader. Another one holds where each thing is
// now and where it was in the picture before, for the smoothing asks that (src/look/before.ts). Neither bodies nor shadows.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { Fn, attribute, cameraViewMatrix, clamp, float, mix, sin, step, texture, vec2, vec3, vec4 } from '../look/tsl';
import { placed } from '../look/before';
import { weathering } from '../look/weathering';
import { builds, PART, PIECE, ROTOR, type Kit, type Name } from './forms';
import { TOLD, yields, type Air, type Mover } from './movers';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any; const { cos, faceDirection, ivec2, textureLoad, varyingProperty, vertexIndex, select } = TSL as unknown as Record<string, N>;
/** points in a row of the picture of points */ const ROW = 512, /** numbers in the picture of places for one thing: now, and before */ SLOT = TOLD * 2;
/** things at once, and pieces at once */ const MOST = { desk: [480, 1400], phone: [240, 700] } as const; /* (all places go to the chip in every picture: so no more of them than are ever seen, of 4,292 views over the whole city the fullest showed 306) */
/** m that whoever flies leaves him */ const ROOM = 5;
const FLIERS: ReadonlySet<Name> = new Set(['drone', 'bird', 'patrol']);

const BLOCK = 40; /** m */ const MOVED = 12;
export function blocks(all: readonly Mover[]): { at: readonly [number, number, number]; round: number; reach: number; all: Mover[] }[] {
  const cells = new Map<string, Mover[]>(), out: ReturnType<typeof blocks> = []; for (const m of all) { if (m.round > BLOCK / 2) { out.push({ at: m.at, round: m.round + m.wide, reach: m.reach, all: [m] }); continue; } const id = `${m.at.map((v) => Math.floor(v / BLOCK)).join()},${m.reach > 100}`, l = cells.get(id); if (l) l.push(m); else cells.set(id, [m]); }
  for (const l of cells.values()) { const at = [0, 1, 2].map((k) => (Math.floor(l[0]!.at[k]! / BLOCK) + .5) * BLOCK) as [number, number, number]; out.push({ at, round: Math.max(...l.map((m) => Math.hypot(m.at[0] - at[0], m.at[1] - at[1], m.at[2] - at[2]) + m.round + m.wide)), reach: Math.max(...l.map((m) => m.reach)), all: l }); }
  return out;
}
export class Solid {
  readonly mesh: THREE.Mesh; /** what was drawn last: things and triangles */ readonly drew = { things: 0, triangles: 0 };
  private readonly kits: Record<Name, Kit>; private readonly told: THREE.DataTexture; private readonly numbers: Float32Array; private readonly list: Float32Array; private readonly pieces: THREE.InstancedBufferAttribute; private readonly geometry = new THREE.InstancedBufferGeometry(); private n = 0; private readonly most: readonly [number, number]; private readonly points: THREE.DataTexture;
  /** pieces that are enough for one picture (28,000 triangles, on phones 13,000), and how much of its distance a fine form keeps */ private readonly enough: number; private fine = 1;
  private readonly ahead = new THREE.Vector3(); private readonly asked = new THREE.Vector3(1e9, 0, 0); private close: Solid['cells'] = []; /** what stands or stays near one place, by blocks of 40 m, so that a glance at the block is enough; and each that goes far for itself */ private readonly cells: readonly { at: readonly [number, number, number]; round: number; reach: number; all: Mover[] }[];
  constructor(readonly all: readonly Mover[], phone: boolean) {
    this.cells = blocks(all); const { points, kits } = builds(); this.kits = kits; this.most = phone ? MOST.phone : MOST.desk; this.enough = phone ? 400 : 870; const many = points.length / 12, rows = Math.ceil(many / ROW), held = new Float32Array(ROW * 3 * rows * 4); held.set(points);
    this.points = new THREE.DataTexture(held, ROW * 3, rows, THREE.RGBAFormat, THREE.FloatType); this.points.needsUpdate = true;
    this.numbers = new Float32Array(SLOT * this.most[0]); this.told = new THREE.DataTexture(this.numbers, SLOT / 4, this.most[0], THREE.RGBAFormat, THREE.FloatType); this.told.needsUpdate = true;
    this.list = new Float32Array(this.most[1] * 2); this.pieces = new THREE.InstancedBufferAttribute(this.list, 2); this.pieces.setUsage(THREE.DynamicDrawUsage);
    const g = this.geometry; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PIECE * 9), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(PIECE * 9), 3)); g.setAttribute('piece', this.pieces); g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, this.material()); this.mesh.name = 'what moves in the city'; this.mesh.frustumCulled = false; this.mesh.castShadow = false; this.mesh.receiveShadow = false;
  }
  private material(): THREE.Material {
    const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, metalness: 0 }); m.name = 'what moves'; const paint: N = varyingProperty('vec4', 'mvPaint'), out: N = varyingProperty('vec4', 'mvOut'), own: N = varyingProperty('vec3', 'mvOwn');
    const piece: N = attribute('piece', 'vec2'), point: N = piece.x.toInt().mul(PIECE * 3).add(vertexIndex.toInt()), read = (k: number): N => textureLoad(this.points, ivec2(point.mod(ROW).mul(3).add(k), point.div(ROW))), tell = (k: number): N => textureLoad(this.told, ivec2(k, piece.y.toInt()));
    const turn = (v: N, w: N): N => { const cy: N = cos(w.x), sy: N = sin(w.x), cx: N = cos(w.y), sx: N = sin(w.y), cz: N = cos(w.z), sz: N = sin(w.z), a: N = vec3(v.x.mul(cz).sub(v.y.mul(sz)), v.x.mul(sz).add(v.y.mul(cz)), v.z).toVar(), b: N = vec3(a.x, a.y.mul(cx).sub(a.z.mul(sx)), a.y.mul(sx).add(a.z.mul(cx))).toVar(); return vec3(b.x.mul(cy).add(b.z.mul(sy)), b.y, b.z.mul(cy).sub(b.x.mul(sy))); };
    const is = (part: N, k: number): N => step(part.sub(k).abs(), .5);
    // where a point of the form is, with its part turned, flapped, blown or stretched
    const bent = (p: N, part: N, beat: N, how: N): N => {
      const q: N = p.toVar(), hub: N = vec2(p.x.sign(), p.z.sign()).mul(ROTOR), r: N = p.xz.sub(hub), c: N = cos(beat), s: N = sin(beat);
      const rotor: N = vec3(hub.x.add(r.x.mul(c).sub(r.y.mul(s))), p.y, hub.y.add(r.x.mul(s).add(r.y.mul(c)))), up: N = sin(beat).mul(how.z).mul(.85).add(.12), wing: N = vec3(p.x.mul(cos(up)), p.y.add(p.x.abs().mul(sin(up))), p.z);
      const hangs: N = p.y.negate().max(0), blown: N = sin(beat.add(p.x.mul(1.4)).sub(hangs.mul(2.1))).add(sin(beat.mul(.57).add(p.x.mul(.6))).mul(.8)).mul(hangs).mul(how.z), cloth: N = vec3(p.x.mul(how.y), p.y.add(blown.abs().mul(.25)), p.z.add(blown));
      const steps: N = sin(beat.add(select(p.x.mul(p.z).greaterThan(0), 0, Math.PI))).mul(how.z), leg: N = vec3(p.x, p.y, p.z.add(steps.mul(float(.2).sub(p.y)).max(-.09).min(.09).mul(step(p.y, .2)))), tail: N = vec3(p.x.add(sin(how.w.add(p.z.mul(6))).mul(p.z.add(.2).min(0)).mul(.45)), p.y.add(p.z.add(.22).min(0).abs().mul(.55)), p.z);
      q.assign(mix(q, rotor, is(part, PART.rotor))); q.assign(mix(q, wing, is(part, PART.wing))); q.assign(mix(q, cloth, is(part, PART.cloth))); q.assign(mix(q, vec3(p.x, p.y.mul(how.y), p.z), is(part, PART.rope))); q.assign(mix(q, vec3(0, 0, 0), is(part, PART.load).mul(step(how.x, .5)))); q.assign(mix(q, leg, is(part, PART.leg))); q.assign(mix(q, tail, is(part, PART.tail))); return q;
    };
    const stands = (k: number, p: N, part: N): N => { const at: N = tell(k).toVar(), w: N = tell(k + 1).toVar(), how: N = tell(k + 3).toVar(); return turn(bent(p, part, w.w, how), w).mul(at.w).add(at.xyz); };
    const now: N = Fn(() => {
      const form: N = read(0).toVar(), way: N = read(1).toVar(), dye: N = read(2).toVar(), w: N = tell(1).toVar(), hue: N = tell(2).toVar(), how: N = tell(3).toVar(), beat: N = how.w.fract();
      const red: N = is(form.w, PART.red), blue: N = is(form.w, PART.blue), on: N = mix(1, step(beat, .5).mul(step(beat.mul(8).fract(), .6)), red).mul(mix(1, step(.5, beat).mul(step(beat.mul(8).fract(), .6)), blue));
      paint.assign(vec4(dye.xyz.mul(mix(vec3(1), hue.xyz, step(dye.w, 0))), dye.w.abs())); out.assign(vec4(turn(way.xyz, w), way.w.mul(hue.w).mul(on))); own.assign(form.xyz.mul(tell(0).w)); return stands(0, form.xyz, form.w);
    }), before: N = Fn(() => { const form: N = read(0).toVar(); return stands(4, form.xyz, form.w); });
    m.positionNode = placed(() => now(), () => before()); const normal: N = out.xyz.normalize().mul(faceDirection); m.normalNode = cameraViewMatrix.mul(vec4(normal, 0)).xyz.normalize();
    // (worn: the same dirt as on the city's walls, read along whichever side the point looks to)
    const side: N = out.xyz.abs(), flat: N = mix(own.xz, mix(own.zy, own.xy, step(side.x, side.z)), step(side.y, side.x.max(side.z))), dirt: N = (texture(weathering(), flat.mul(.31)) as N).r;
    m.colorNode = vec4(paint.xyz.mul(clamp(dirt.mul(1.1).add(.4), .45, 1.15)), 1); m.roughnessNode = clamp(paint.w.add(dirt.sub(.5).mul(.3)), .1, 1); m.emissiveNode = paint.xyz.mul(out.w); return m;
  }
  /** once a picture: `t` the city's seconds */
  draw(t: number, camera: THREE.PerspectiveCamera, him: { x: number; y: number; z: number }, air: Air): void {
    const { numbers, list, most, ahead } = this, e = camera.matrixWorld.elements, ex = e[12]!, ey = e[13]!, ez = e[14]!, high = Math.tan(camera.fov * Math.PI / 360), wide = Math.hypot(high, high * camera.aspect) * 1.06, slant = Math.hypot(1, wide); camera.getWorldDirection(ahead); this.n++; let things = 0, pieces = 0;
    /** how far off it is, or -1: it is not in the picture */ const sees = (x: number, y: number, z: number, r: number, reach: number): number => { const X = x - ex, Y = y - ey, Z = z - ez, d2 = X * X + Y * Y + Z * Z; if (d2 > (reach + r) ** 2) return -1; const f = X * ahead.x + Y * ahead.y + Z * ahead.z; if (f < -r) return -1; return Math.sqrt(Math.max(0, d2 - f * f)) > Math.max(0, f) * wide + r * slant ? -1 : Math.sqrt(d2); };
    /* (the city's list of blocks is gone through only when the lens has moved on by some metres; in between a short one, of those that can come into reach until then) */ if ((this.asked.x - ex) ** 2 + (this.asked.y - ey) ** 2 + (this.asked.z - ez) ** 2 > MOVED ** 2) { this.asked.set(ex, ey, ez); this.close = this.cells.filter(({ at, round, reach }) => (at[0] - ex) ** 2 + (at[1] - ey) ** 2 + (at[2] - ez) ** 2 < (round + reach + MOVED) ** 2); }
    for (const cell of this.close) if (sees(cell.at[0], cell.at[1], cell.at[2], cell.round, cell.reach) >= 0) for (const m of cell.all) {
      if (things >= most[0]) break; if (sees(m.at[0], m.at[1], m.at[2], m.round + m.wide, m.reach) < 0) continue; const at = things * SLOT, pose = numbers.subarray(at, at + TOLD); m.put(t, pose, air); if (!pose[3]) continue; if (FLIERS.has(m.name)) yields(pose, him, ROOM);
      const d = sees(pose[0]!, pose[1]!, pose[2]!, m.wide, m.reach); if (d < 0) continue; const { from, many } = d < m.near * this.fine ? this.kits[m.name].near : this.kits[m.name].far; if (pieces + many > most[1]) continue;
      numbers.set(m.seen === this.n - 1 ? m.was : pose, at + TOLD); m.was.set(pose); m.seen = this.n; for (let k = 0; k < many; k++) { list[pieces * 2] = from + k; list[pieces * 2 + 1] = things; pieces++; } things++;
    }
    /* (too much at once: the fine forms begin nearer to him, until it is enough again) */ if (pieces > this.enough) this.fine = Math.max(.2, this.fine * .94); else if (pieces < this.enough * .8 && this.fine < 1) this.fine = Math.min(1, this.fine * 1.01);
    this.geometry.instanceCount = pieces; this.mesh.visible = pieces > 0; this.pieces.clearUpdateRanges(); this.pieces.addUpdateRange(0, pieces * 2); this.pieces.needsUpdate = true; this.told.needsUpdate = true; this.drew.things = things; this.drew.triangles = pieces * PIECE;
  }
  /** it was drawn in the last three seconds or so: where it was then is still about right */ readonly lately = (m: Mover): boolean => m.seen > this.n - 180;
  /** it was drawn in the last picture */ readonly has = (m: Mover): boolean => m.seen === this.n;
  dispose(): void { this.mesh.removeFromParent(); this.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.told.dispose(); this.points.dispose(); }
}
