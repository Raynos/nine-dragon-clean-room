// Mission 1's things on the parts page (row L23): the night market's whole and broken ones side by side (?show=night), and what belongs to
// the cable car (?show=car): the inside of the cabin, and beside it the hatch, the clips, the brake handle and the bucket.
import * as THREE from 'three/webgpu';
import { BRAKE, CABIN, HATCH, brakeFoot, brakeLever, bucket, cabin, clip, hatchFrame, hatchLid } from '../../src/look/kit/car';
import { cabinPrints } from '../../src/look/kit/prints';
import { Block, type Ask, type PartName } from '../../src/look/kit/block';
import { Shape, type V3 } from '../../src/look/parts/shape';
import { INOX, p, plain } from '../../src/look/things/make';
import { climbWall } from '../../src/look/kit/climb-wall';
import { beam, washing } from '../../src/one/m2/wall-look';
import { stillPeople } from '../../src/one/stills';
import type { Shown } from './places';

const tip = (deg: number): THREE.Quaternion => new THREE.Quaternion().setFromEuler(new THREE.Euler(deg * Math.PI / 180, 0, 0));

export function night(ask: URLSearchParams): Shown {
  const s = new Shape(), b = new Block(), lit = ask.get('lit') !== 'no', seed = Number(ask.get('seed') ?? 7), solids: [V3, V3][] = [[[-40, -1, -20], [40, -.02, 40]], [[-20, 0, -4], [20, 7, 0]]], X = 15;
  s.quad([-X, 0, 14], [X, 0, 14], [X, 0, 0], [-X, 0, 0], p('paving-slabs', [.8, .82, .88], { wet: .9, grime: .6 })); s.quad([-X, 0, 0], [X, 0, 0], [X, 7, 0], [-X, 7, 0], p('concrete-stained', [.8, .82, .84], { wet: .7, grime: .9 }));
  const put = (n: PartName, x: number, z = 0, y = 0, o: Partial<Ask> = {}): void => { b.hang(n, [x, y, z], 0, { seed, open: lit, ...o }); };
  put('stall', -12); put('stallDown', -9); put('stallIce', -6); put('awning', -1.6, 0, 3.15); put('awningDown', 3, 0, 3.15); put('tank', 7); put('tankDown', 9.6); put('shutter', 12.6);
  put('lampPost', -4.2, 1.2); put('lampPost', 5.4, 1.2, 0, { open: false }); put('marketSign', -10.6, .3, 3.6); put('marketSignDown', -7.6, 4.2); put('iceHeap', -3.6, 4.4); put('iceLoose', -1, 4.4); put('shards', 1.6, 5); put('hose', 3.6, 5.2); put('grilleFrame', 9.4, 5); put('grille', 9.4, 5); put('pillar', 13, 5);
  for (let i = 0; i < 6; i++) s.lamp({ at: [-12 + i * 5, 4.6, 5.2], colour: i % 3 === 1 ? [1, .35, .3] : [1, .74, .46], power: 34, reach: 10, kind: 'lamp' });
  const at = (x: number, z = 4.6, y = .5, far = 3.4, fov = 46): { eye: V3; at: V3; fov: number } => ({ eye: [x - .7, 1.75, z + far], at: [x, y, z], fov });
  return { title: 'Night market, whole and broken', words: `${b.triangles.toLocaleString('en')} triangles`, next: { Next: `?show=night&seed=${seed + 1}`, Dark: '?show=night&lit=no' }, place: { shapes: { ground: s, things: b.walls }, green: b.leaves, cloth: b.washing, awnings: b.awnings, goods: b.goods, solids, wet: undefined, exposure: 1.4,
    spots: { all: { eye: [0, 5.5, 17], at: [0, 1.2, 1.5], fov: 62 }, stalls: { eye: [-9, 2.1, 4.6], at: [-9, .4, .3], fov: 78 }, fallen: at(-6, .7, .3, 2.6), awnings: { eye: [.6, 2, 7.4], at: [.6, 1, 1.2], fov: 62 }, post: { eye: [-4.7, 1.8, 3.6], at: [-4.2, 1.9, 1.2], fov: 62 }, key: { eye: [-4.35, 1.6, 2.2], at: [-4.2, 1.45, 1.3], fov: 45 }, sign: { eye: [-8.6, 2, 8], at: [-7.6, .5, 4.6], fov: 48 }, ice: at(-2.3, 4.9, .1), tanks: { eye: [8.2, 1.6, 4.4], at: [8.2, .8, .4], fov: 58 }, grille: { eye: [8.6, 1.7, 10], at: [9.4, 1.5, 5], fov: 52 } } } };
}

export function car(ask: URLSearchParams): Shown {
  const s = new Shape(), t = new Shape(), { x: X, z: Z, high: H } = CABIN, solids: [V3, V3][] = [[[-X - .2, -.3, -Z - .2], [X + .2, 0, Z + .2]], [[-X - .2, H, -Z - .2], [X + .2, H + .3, Z + .2]], [[-X - .2, 0, -Z - .2], [X + .2, H, -Z]], [[-X - .2, 0, Z], [X + .2, H, Z + .2]]], open = Number(ask.get('open') ?? 1), WALL = p('metal-green', [1.35, 1.3, 1.1], { grime: .7, wet: .2 }), LOW = p('metal-flaking', [.5, .2, .3], { grime: .7, wet: .3 });
  s.quad([-X, 0, Z], [X, 0, Z], [X, 0, -Z], [-X, 0, -Z], p('concrete-plain', [.42, .36, .34], { wet: .6, grime: .6 })); s.quad([-X, H, -Z], [X, H, -Z], [X, H, Z], [-X, H, Z], p('metal-green', [1.5, 1.45, 1.3], { grime: .6 }));
  for (const a of [-1, 1]) { s.at([0, 0, a * Z], a > 0 ? 180 : 0, () => { s.box([-X, 0, -.1], [X, .9, 0], LOW); s.box([-X, .9, -.1], [X, H, 0], WALL); }); for (const e of [-1, 1]) { const z0 = Math.min(e * 1.3, e * Z), z1 = Math.max(e * 1.3, e * Z), x0 = a > 0 ? X : -X - .1, x1 = a > 0 ? X + .1 : -X; s.box([x0, 0, z0], [x1, .9, z1], LOW); s.box([x0, 2.2, z0], [x1, H, z1], WALL); for (let i = 0; i <= 4; i++) { const z = z0 + (z1 - z0) * i / 4; s.box([x0, .9, Math.max(z0, z - .08)], [x1, 2.2, Math.min(z1, z + .08)], WALL); } solids.push([[x0, 0, z0], [x1, .9, z1]], [[x0, 2.2, z0], [x1, H, z1]]); } }
  cabin(t, { seed: Number(ask.get('seed') ?? 1) }); t.at([.7, 0, -5.4], 20, () => bucket(t, { seed: 3, knives: true }));
  // outside, on a piece of roof: the hatch, five clips on their rail, the brake handle
  s.at([12, 0, 0], 0, () => { const q = p('metal-flaking', [.45, .5, .55], { wet: 1, grime: .5 }), h = HATCH.half; for (const [lo, hi] of [[[-3, -.3, -3], [3, 0, -h]], [[-3, -.3, h], [3, 0, 3]], [[-3, -.3, -h], [-h, 0, h]], [[h, -.3, -h], [3, 0, h]]] as [V3, V3][]) s.box(lo, hi, q); s.tube([[-3, .1, 2.6], [3, .1, 2.6]], .03, INOX, 10); s.lamp({ at: [-1.6, 2.4, 2.2], colour: [1, .75, .5], power: 30, reach: 9, kind: 'lamp' }); s.lamp({ at: [2.4, 2.2, .4], colour: [.5, .7, 1], power: 24, reach: 9, kind: 'lamp' }); s.quad([-3, -3, 3], [3, -3, 3], [3, -3, -3], [-3, -3, -3], plain([.02, .02, .022])); });
  t.at([12, 0, 0], 0, () => { hatchFrame(t); t.at(HATCH.hinge, 0, () => hatchLid(t), tip(-HATCH.open * open)); for (let i = 0; i < 5; i++) t.at([-1.2 + i * .28, .1, 2.6], 0, () => clip(t, { seed: i + 1 })); t.at([2.1, 0, 1], -35, () => { brakeFoot(t); t.at(BRAKE.pivot, 0, () => brakeLever(t), tip(BRAKE.off)); }); });
  return { title: 'Cable car', words: `${t.triangles.toLocaleString('en')} triangles`, next: { 'Lid shut': '?show=car&open=0' }, place: { begin: async (stage) => { stage.scene.add(await cabinPrints({ car: 3, reward: ask.has('reward') })); }, shapes: { shell: s, things: t }, solids, exposure: 1.4, spots: { inside: { eye: [-.5, 1.65, 4.8], at: [.25, 1.25, -4], fov: 66 }, bench: { eye: [.3, 1.5, -1.4], at: [2, .7, -4], fov: 58 }, bucket: { eye: [.2, .95, -4.5], at: [.7, .2, -5.4], fov: 46 }, hatch: { eye: [10.9, 1.7, 2.4], at: [12, -.05, -.5], fov: 58 }, clips: { eye: [11.1, .75, 3.6], at: [11.4, 0, 2.6], fov: 48 }, brake: { eye: [13, 1.45, 2.9], at: [14.1, .65, 1], fov: 46 } } } };
}

/** Mission 2's climb: the whole house front, before sunrise (row L23). `&hour=`; spots follow him up */
export function climb(ask: URLSearchParams): Shown {
  const w = climbWall(Number(ask.get('seed') ?? 5)), b = w.block, solids: [V3, V3][] = [[[-14, -1, -10], [14, 0, 10]], [[-14, 0, -10], [14, 20, 0]], [[-14, 20, -10], [14, 31, -3]], [[-14, 31, -10], [14, 40, -6]], [[-14, 40, -14], [14, 46, -9]]], on = (x: number, y: number, z: number, side = .5): { eye: V3; at: V3; fov: number } => ({ eye: [x + side, y + .2, z + 4.6], at: [x, y + 1, z], fov: 62 });
  return { title: 'The climb', words: `${b.triangles.toLocaleString('en')} triangles, ${w.lamps.length} lamps, ${b.walls.panes.length} windows`, next: {}, place: { begin: async (stage) => {
    // the washing he cuts and the torches, as in the mission: `&cut=1` the lines are cut
    const V = (x: number, y: number, z: number) => ({ x, y, z }), lines = [{ id: 'one', a: V(-3.2, 13.6, 2.2), b: V(3.4, 13.6, 2.2), drop: 4.2 }, { id: 'two', a: V(-4, 39.4, -4.2), b: V(4, 39.4, -4.2), drop: 4.6 }].map((l) => washing(l)), open = ask.has('cut') ? 1 : .28; let t = 0; stage.scene.add((await stillPeople(w.people)).group);
    for (const [from, to] of [[V(3, 9.6, 16), V(1.6, 12, 0)], [V(-3, 35.6, 14), V(1, 34.6, -6)]] as const) { const q = beam(Number(ask.get('half') ?? .125)); q.draw(from, to); stage.scene.add(q.group); }
    const torches = [{ from: V(3, 9.6, 16), to: V(1.6, 12, 0), half: .125 }, { from: V(-3, 35.6, 14), to: V(1, 34.6, -6), half: .12 }]; lines.forEach((l, i) => { stage.scene.add(l.group); l.draw(9, open, 0, torches[i]); }); stage.each.push((dt) => { t += dt; lines.forEach((l, i) => l.draw(dt, open, t, torches[i], Number(ask.get('thick') ?? 1))); });
  }, shapes: w.look.shapes, green: b.leaves, cloth: b.washing, awnings: b.awnings, goods: b.goods, solids, haze: true, hour: 5.7, without: 'rain,mirror', exposure: 1.2,
    spots: { foot: { eye: [.6, 1.9, 9.4], at: [0, 5, 0], fov: 66 }, all: { eye: [3, 12, 46], at: [0, 22, -4], fov: 60 }, a: on(0, 3, 0), b: on(1, 11, 0), c: on(6.6, 15, 0), ledge: { eye: [6, 21.8, 0], at: [1, 23.5, -3], fov: 66 }, hook: { eye: [1.5, 21.6, 1], at: [2, 28, -3], fov: 66 }, d: on(0, 34, -6), e: on(0, 42, -9), left: { eye: [-3, 12, 8], at: [-9, 13, 0], fov: 60 } } } };
}
