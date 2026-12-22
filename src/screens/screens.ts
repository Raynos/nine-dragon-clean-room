// The screens of a place (row R7): walls of lamps, old glass sets and flat panels, each with its own size, age, colour, dirt
// and cracks, all showing the one picture of a Channel in step. All of them are one mesh with one material.
//
//   const screens = new Screens(channel.picture, list, await glassPictures());
//   scene.add(screens.mesh);   screens.turn('corner', false);   screens.tick(dt)
//
// Cost: 1 draw for all of a place's screens, and once more in a mirror. A flat one has 2 triangles, an old set 96.
// About 0.4 ms for thirty of them, channel and mirror too: 5.0 ms with them and 4.6 without, the quickest of two rounds at
// 1600 x 900 on an M5 Pro, taken in the timing queue. An estimate: one round without them was slower.
import * as THREE from 'three/webgpu';
import { uniformArray } from 'three/tsl';
import { Fn, abs, atan, attribute, cameraPosition, clamp, dot, float, floor, fract, fwidth, length, max, min, mix, normalWorldGeometry, normalize, positionWorld, sin, smoothstep, step, texture, uniform, uv, vec2, vec3 } from '../look/tsl';
import { grad } from '../look/parts/grad';
import type { V3 } from '../look/parts/shape';
import { HIGH, WIDE } from './channel';
import cracksUrl from './art/cracks.webp?url';
import dirtUrl from './art/dirt.webp?url';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
/** `lamps`: a wall of small lamps, for outdoors. `set`: an old glass set. `panel`: a flat screen */
export type Kind = 'lamps' | 'set' | 'panel';
const KINDS: Kind[] = ['lamps', 'set', 'panel'];
export interface Screen {
  id: string; kind: Kind;
  /** its middle, on the glass; `turn` as in Shape.at (degrees, 0 faces +z), `lean` tips it down */
  at: V3; turn: number; lean?: number;
  wide: number; tall: number;
  /** each 0 to 1. `roll`: the picture slips upward, as on a set nobody mends */
  age?: number; dirt?: number; crack?: number; roll?: number;
  /** always the whole picture, never another cut: the street's great wall, and glass that is hard enough to read */
  whole?: boolean;
  /** what its glass does to the colours, and how bright it is beside others of its kind */
  tint?: V3; bright?: number;
  /** the street whose power it hangs on, for its light in the grids. A screen has a battery: the street may go dark and it stays on */
  circuit?: number;
}
export const MOST = 64;
/** how bright white is, by kind, beside the 5.5 of a lit window */
const SHINE: Record<Kind, number> = { lamps: 6.5, set: 5.5, panel: 6 };
/** the size of one lamp in a wall of them, and of one cabinet, m */
export const CABINET = 0.96;
const PITCH = 0.016;
/** seconds to go off or come on */
const SWITCH = 0.55;

export interface Glass { cracks: THREE.Texture; dirt: THREE.Texture;
  /** TSL: the light in the air at a place, for the dirt and for what the glass mirrors. CityLight: `(p) => light.grids.air(p).light`. Without it, a little is taken for granted */
  air?: (p: N) => N }
export async function glassPictures(): Promise<Glass> {
  const load = new THREE.TextureLoader(), [cracks, dirt] = await Promise.all([load.loadAsync(cracksUrl), load.loadAsync(dirtUrl)]);
  cracks.name = 'Screens • cracks'; dirt.name = 'Screens • dirt'; for (const t of [cracks, dirt]) t.anisotropy = 4; return { cracks, dirt };
}

/** right, up and out of a screen, and a place on it */
export function frameOf(s: Pick<Screen, 'at' | 'turn' | 'lean'>): THREE.Matrix4 {
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.turn * Math.PI / 180).multiply(leanOf(s.lean));
  return new THREE.Matrix4().compose(new THREE.Vector3(...s.at), q, new THREE.Vector3(1, 1, 1));
}
export const leanOf = (lean = 0): THREE.Quaternion => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), lean * Math.PI / 180);
/** how much of the picture a screen shows, across and up: it fills the glass, and what hangs over is cut */
export function cropOf(wide: number, tall: number): [number, number] { const r = wide / tall / (WIDE / HIGH); return r < 1 ? [r, 1] : [1, 1 / r]; }
/** Where a face's eyes and mouth are in the show's pictures: left, foot, right, top. Whoever paints him elsewhere widens this */
export const FACE = [0.33, 0.44, 0.57, 0.81] as const;
/** What a screen shows of the picture: the middle of its view, across and up, and how much of the whole it takes in */
export type Cut = readonly [x: number, y: number, much: number];
export const WHOLE: Cut = [0.5, 0.5, 1], CUTS: readonly Cut[] = [[0.46, 0.64, 0.52], [0.57, 0.66, 0.66]]; // he fills the glass; he sits to one side
const over = (s: Shaped, k: Cut): [number, number, number, number] => { const c = cropOf(s.wide, s.tall); return FACE.map((v, i) => (v - k[i % 2]!) / (c[i % 2]! * k[2]) + 0.5) as [number, number, number, number]; };
type Shaped = Pick<Screen, 'kind' | 'wide' | 'tall' | 'whole'>;
/** the other cuts a screen may show: those that leave his eyes and mouth on it */
export const cutsOf = (s: Shaped): Cut[] => (s.whole ? [] : CUTS.filter((k) => over(s, k).every((v) => v > 0 && v < 1)));
/** Who shows another cut at this moment, and which: one of each kind, an old set, a flat panel and a wall of lamps, each for a
 *  while, and never all changing at once. The voice stays in step, for it is the same picture. */
export function cutsAt(list: readonly Shaped[], t: number): Map<number, Cut> {
  const out = new Map<number, Cut>();
  KINDS.forEach((kind, k) => {
    const may = list.flatMap((s, i) => (s.kind === kind && cutsOf(s).length ? [i] : [])); if (may.length < 2) return; // (one alone would never show the whole)
    const turn = Math.floor(t / 7.5 + k / 3), i = may[(turn * 2 + Math.floor(turn / may.length) + k) % may.length]!, own = cutsOf(list[i]!); out.set(i, own[(turn + k) % own.length]!);
  });
  return out;
}
/** The part of a screen on which nothing may be dead, whatever cut it shows, from its left foot, 0 to 1: a wall of lamps is mended by the whole cabinet */
export function mended(s: Shaped): [number, number, number, number] {
  const all = [WHOLE, ...cutsOf(s)].map((k) => over(s, k)), [a, b, d, e] = [0, 1, 2, 3].map((i) => (i < 2 ? Math.min : Math.max)(...all.map((q) => q[i]!))) as [number, number, number, number];
  if (s.kind !== 'lamps') return [a, b, d, e];
  const n = [s.wide / CABINET, s.tall / CABINET] as const; return [Math.floor(a * n[0]) / n[0], Math.floor(b * n[1]) / n[1], Math.ceil(d * n[0]) / n[0], Math.ceil(e * n[1]) / n[1]];
}
/** how bright white is on it */
export const shineOf = (s: Screen): number => SHINE[s.kind] * (s.bright ?? 1) * (1 - 0.35 * (s.age ?? 0));

function glassMesh(list: readonly Screen[]): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], t: number[] = [], size: number[] = [], glass: number[] = [], tint: number[] = [], crop: number[] = [], whole: number[] = [], index: number[] = [], v = new THREE.Vector3();
  list.forEach((s, i) => {
    const m = frameOf(s), old = s.kind === 'set', nx = old ? 8 : 1, ny = old ? 6 : 1, first = p.length / 3, bulge = old ? s.wide * 0.055 : 0, c = cropOf(s.wide, s.tall), k = s.tint ?? [1, 1, 1], w4 = mended(s);
    for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) {
      const a = x / nx, b = y / ny, u = a * 2 - 1, w = b * 2 - 1;
      v.set(u * s.wide / 2, w * s.tall / 2, bulge * (1 - u * u * 0.6) * (1 - w * w * 0.6) - bulge * 0.16).applyMatrix4(m); p.push(v.x, v.y, v.z);
      v.set(old ? u * 0.13 : 0, old ? w * 0.1 : 0, 1).normalize().transformDirection(m); n.push(v.x, v.y, v.z);
      t.push(a, b); size.push(i, s.wide, s.tall, KINDS.indexOf(s.kind)); glass.push(s.age ?? 0, s.dirt ?? 0, s.crack ?? 0, s.roll ?? 0); tint.push(k[0], k[1], k[2], shineOf(s)); crop.push(...c); whole.push(...w4);
    }
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const q = first + y * (nx + 1) + x; index.push(q, q + 1, q + nx + 2, q, q + nx + 2, q + nx + 1); }
  });
  const g = new THREE.BufferGeometry(), put = (name: string, a: number[], w: number): void => { g.setAttribute(name, new THREE.Float32BufferAttribute(a, w)); };
  put('position', p, 3); put('normal', n, 3); put('uv', t, 2); put('aScreen', size, 4); put('aGlass', glass, 4); put('aTint', tint, 4); put('aCrop', crop, 2); put('aMended', whole, 4); g.setIndex(index); return g;
}

export class Screens {
  readonly mesh: THREE.Mesh; readonly time = uniform(0);
  /** true while he is on: then a few of the screens show another cut now and then */
  cutting = false;
  /** how far on each one is, 0 to 1, and its cut */
  private readonly state = Array.from({ length: MOST }, () => new THREE.Vector4(1, ...WHOLE)); private readonly to: number[];
  private readonly byId = new Map<string, number>();
  constructor(picture: THREE.Texture, readonly list: readonly Screen[], glass: Glass) {
    if (list.length > MOST) throw new Error(`${list.length} screens in one place: ${MOST} is the most`);
    list.forEach((s, i) => this.byId.set(s.id, i)); this.to = list.map(() => 1);
    this.mesh = new THREE.Mesh(glassMesh(list), this.material(picture, glass)); this.mesh.name = 'Screens'; this.mesh.matrixAutoUpdate = false;
  }
  private at(id: string): number { const i = this.byId.get(id); if (i === undefined) throw new Error(`no screen ${id}`); return i; }
  turn(id: string, on: boolean): void { this.to[this.at(id)] = on ? 1 : 0; }
  isOn(id: string): boolean { return this.to[this.at(id)] > 0; }
  /** how far on it is, 0 to 1: its lamps burn by this */
  level(i: number): number { return this.state[i].x; }
  tick(dt: number): void { this.time.value = ((this.time.value as number) + dt) % 3600; const cuts = this.cutting ? cutsAt(this.list, this.time.value as number) : null; this.to.forEach((to, i) => { const s = this.state[i], k = cuts?.get(i) ?? WHOLE; s.y = k[0]; s.z = k[1]; s.w = k[2]; s.x += Math.max(-dt / SWITCH, Math.min(dt / SWITCH, to - s.x)); }); }
  dispose(): void { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }

  private material(picture: THREE.Texture, glass: Glass): THREE.Material {
    // (not lit by the lamps one by one: a screen's own lamp would shine back in its own glass, and it costs a third of this)
    const m = new THREE.MeshBasicNodeMaterial(); m.name = 'Screens';
    const s: N = uv(), it: N = attribute('aScreen', 'vec4'), g: N = attribute('aGlass', 'vec4'), dye: N = attribute('aTint', 'vec4'), crop: N = attribute('aCrop', 'vec2'), t: N = this.time;
    const index: N = floor(it.x.add(0.5)), wide: N = it.yz, kind: N = floor(it.w.add(0.5)), lamps: N = step(kind, 0.5), old: N = step(0.5, kind).mul(step(kind, 1.5)), { age, dirt, crack, roll } = { age: g.x, dirt: g.y, crack: g.z, roll: g.w };
    const now: N = (uniformArray(this.state) as N).element(index.toInt()), on: N = now.x, view = (at: N): N => at.sub(0.5).mul(crop).mul(now.w).add(now.yz), die = (q: N, k: number): N => fract(sin(dot(q, vec2(127.1, 311.7)).add(index.mul(7.13)).add(k)).mul(43758.5453));
    const flat: N = view(s), sound: N = attribute('aMended', 'vec4'), face: N = step(sound.x, s.x).mul(step(s.x, sound.z)).mul(step(sound.y, s.y)).mul(step(s.y, sound.w));

    // an old set: it closes to a line when it goes off, its picture slips and shivers, and lines tear
    const closing: N = old.mul(float(1).sub(on)), shut: N = float(1).sub(smoothstep(0, 0.6, closing)).mul(0.985).add(0.015), narrow: N = float(1).sub(smoothstep(0.6, 1, closing).mul(0.96));
    const mid: N = s.sub(0.5), inside: N = step(abs(mid.y), shut.mul(0.5)).mul(step(abs(mid.x), narrow.mul(0.5)));
    const jump: N = floor(t.mul(0.31)), slip: N = fract(t.mul(roll).mul(0.21).add(sin(t.mul(0.7)).mul(roll).mul(0.12)).add(sin(jump.mul(3.7)).mul(roll).mul(0.2))), rolled: N = fract(mid.y.div(shut).add(0.5).sub(slip).add(1)), row: N = floor(s.y.mul(120)), tear: N = sin(row.mul(0.21).add(t.mul(9))).mul(0.004).add(die(vec2(row, floor(t.mul(12))), 3).sub(0.5).mul(0.006)).mul(roll);
    // cracked glass: every shard shows the picture a little off, and some show nothing
    const hit: N = s.sub(vec2(0.642, 0.322)), far: N = length(hit), way: N = floor(atan(hit.y, hit.x).div(6.2832).add(0.5).mul(11).add(sin(far.mul(9)).mul(0.35))), shard: N = vec2(die(vec2(way, 1), 5), die(vec2(way, 2), 9)).sub(0.5).mul(0.11).mul(crack), dead: N = step(0.82, die(vec2(way, 4), 1)).mul(smoothstep(0.3, 0.16, far)).mul(crack).mul(face.oneMinus()), dim: N = die(vec2(way, 6), 2).mul(0.45).mul(crack).oneMinus();
    // a wall of lamps: near by, one sees each lamp; farther off they run together
    const count: N = wide.div(PITCH), foot: N = max(fwidth(s.x).mul(count.x), fwidth(s.y).mul(count.y)), near: N = smoothstep(0.42, 0.16, foot).mul(lamps), cell: N = floor(s.mul(count)).add(0.5).div(count), dot2: N = fract(s.mul(count)).sub(0.5), bead: N = smoothstep(0.44, 0.24, length(dot2)).mul(3.1);

    const place: N = mix(mix(s, cell, near), vec2(mid.x.div(narrow).add(0.5).add(tear), rolled), old).add(shard), pic: N = view(place);
    const read = (at: N, blur = 0): N => blur ? grad(picture, at, flat.mul(blur)).rgb : grad(picture, at, flat).rgb;
    let c: N = read(pic);
    // old sets glow round what is bright and keep a ghost beside it
    c = mix(c, read(pic.add(vec2(-0.017, 0)), 5), old.mul(age.mul(0.24).add(0.06)));

    // the lines of an old set, and its three colours side by side: gone before they crowd into a haze
    const lines: N = min(wide.y.mul(520), float(300)), fine = (n: N, w: N): N => smoothstep(0.5, 0.2, w.mul(n)), scan: N = sin(s.y.mul(lines).mul(6.2832)).mul(0.24).mul(fine(lines, fwidth(s.y))), thirds: N = s.x.mul(lines).mul(1.33), mask: N = vec3(sin(thirds.mul(6.2832)), sin(thirds.mul(6.2832).add(2.094)), sin(thirds.mul(6.2832).add(4.189))).mul(0.2).mul(fine(lines.mul(1.33), fwidth(s.x)));
    const round: N = mid.mul(2), edge: N = smoothstep(1.02, 0.9, length(vec2(abs(round.x), abs(round.y)).sub(0.72).max(0)).div(0.28)), bar: N = smoothstep(0.035, 0.0, abs(rolled.sub(0.5)).sub(0.465).negate()).mul(step(0.001, roll));
    const snow: N = die(floor(s.mul(vec2(220, 160))).add(floor(t.mul(24)).mul(0.37)), 2).sub(0.5).mul(age.mul(0.05).add(roll.mul(0.07)));
    const tube: N = c.mul(float(1).add(scan)).mul(mask.add(1)).add(snow).add(vec3(0.012, 0.016, 0.02).mul(age)).mul(bar.mul(0.93).oneMinus()).mul(edge).mul(inside).mul(on.oneMinus().mul(2.2).mul(step(0.02, on)).add(1));

    // cabinets: one a shade off, one gone, a seam between; they go out one by one.
    const box: N = floor(s.mul(wide).div(CABINET)), in2: N = fract(s.mul(wide).div(CABINET)), seamWide: N = fwidth(s.x).mul(wide.x).div(CABINET), seam: N = smoothstep(seamWide.add(0.012), 0, min(min(in2.x, in2.x.oneMinus()), min(in2.y, in2.y.oneMinus()))).mul(min(float(0.012).div(seamWide.add(0.001)), 1)), shade: N = die(box, 1), gone: N = step(shade, age.mul(0.045)).mul(face.oneMinus()), stuck: N = step(die(vec2(floor(s.x.mul(count.x).div(4)), box.y), 6), age.sub(0.6).max(0).mul(0.004)).mul(step(0.6, age)); // (a die of nought would light them on a new wall too)
    const warm: N = vec3(die(box, 7), die(box, 8), die(box, 9)).sub(0.5).mul(age.mul(0.26).add(0.03)).add(1), awake: N = step(die(box, 4).mul(0.97), on.sub(0.001)), board: N = c.mul(mix(float(1), bead, near)).mul(warm).mul(shade.mul(age).mul(0.2).oneMinus()).mul(seam.mul(0.55).oneMinus()).mul(gone.oneMinus()).add(vec3(0.02, 0.35, 0.3).mul(stuck).mul(0.5)).mul(awake);

    const panel: N = c.add(vec3(0.004, 0.005, 0.008)).mul(on);
    let seen: N = mix(mix(panel, board, lamps), tube, old);
    // age takes the colour out
    const grey: N = dot(seen, vec3(0.2126, 0.7152, 0.0722)); seen = mix(vec3(grey), seen, age.mul(0.42).oneMinus()).mul(dye.rgb);
    const line: N = (texture(glass.cracks, s) as N).r.mul(crack), dust: N = clamp((texture(glass.dirt, s) as N).r.mul(1.5).add(0.05).mul(dirt), 0, 0.85);
    // light runs along a crack from what is bright beside it
    const glint: N = read(pic, 24).mul(1.6).add(0.05).mul(on);
    seen = mix(seen.mul(dead.mul(0.97).oneMinus()).mul(dim), glint, clamp(line.mul(1.5), 0, 1)).mul(dust.mul(0.75).oneMinus());

    const n: N = normalWorldGeometry, eye: N = normalize(positionWorld.sub(cameraPosition)), back: N = eye.sub(n.mul(dot(eye, n).mul(2))), f: N = float(1).sub(abs(dot(eye, n))), f2: N = f.mul(f), shine: N = f2.mul(f2).mul(f).mul(0.96).add(0.04).mul(mix(float(1), float(0.15), lamps)).mul(dust.oneMinus());
    m.colorNode = Fn(() => {
      const here: N = glass.air ? glass.air(positionWorld.add(n.mul(0.4))) : vec3(0.12, 0.13, 0.17), there: N = glass.air ? glass.air(positionWorld.add(back.mul(3))) : vec3(0.12, 0.13, 0.17);
      return max(seen, 0).mul(dye.a).add(vec3(0.012, 0.013, 0.015).add(vec3(0.2, 0.18, 0.15).mul(dust)).add(line.mul(0.18)).mul(here).div(Math.PI)).add(there.mul(shine).div(Math.PI));
    })();
    return m;
  }
}
