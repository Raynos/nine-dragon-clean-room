// A coat's skirt is a simulated sheet. Whatever the body does under it, the
// sheet must stay sewn to the belt, keep near its own length, and keep the
// body inside it. Measured on the particles, every frame of every gait, on
// stairs, and through the move that first tore it: Siu Ling spinning round
// on the steps and running up them.
//
// The limits are what the cloth holds to with room to spare, not zero. Where
// a knee comes up to the belt there is no room for the cloth to be both its
// own length and outside the leg, and it gives a little of each. Before the
// skirt rode the thighs and knew where the seat was, the same moves gave 77
// to 88 mm of body through the cloth and cloth pulled to three times its
// length (heroPhone): this test fails on that code.
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { create, type Hero } from '../../src/hero/hero';
import type { Tier } from '../../src/hero/params';
import { idleState, type HeroState } from '../../src/hero/state';
import { CAST } from '../../src/hero/cast';
import { Driver, type Scenario } from '../../tools/hero/driver';
import { ground } from '../../tools/hero/stage';
import { ClothGPU } from '../../src/hero/cloth';

const GAITS: Scenario[] = ['idle', 'walk', 'run', 'sprint', 'startstop', 'turn', 'circle', 'ramp', 'stairs', 'dodge', 'jump'];
const DT = 1 / 60;

interface Worst { pin: number; row: number; side: number; long: number; inside: number }
const worst = (): Worst => ({ pin: 0, row: 0, side: 0, long: 0, inside: 0 });
const KEYS = Object.keys(worst()) as (keyof Worst)[];

it('returns just the departing actor’s cloth sheet with the shape', () => {
  const { params, seed, outfit } = CAST.girl;
  const [a, b] = [0, 1].map(() => create(params, seed, 'npc', { outfit, face: new THREE.Texture() }));
  const sheet = a.clothGPU!.tex, shared = ClothGPU.anybody().tex, freed: THREE.Texture[] = [];
  const returned = ({ target }: { target: THREE.Texture }) => freed.push(target);
  for (const tex of [sheet, b.clothGPU!.tex, shared]) tex.addEventListener('dispose', returned);
  const cloth = a.meshes.find((m) => m.name === 'cloth') as THREE.Mesh;
  cloth.geometry.dispose();
  for (const tex of [sheet, b.clothGPU!.tex, shared]) tex.removeEventListener('dispose', returned);
  expect(freed.length).toBe(1); expect(freed[0]).toBe(sheet);
});

it('uses one cloth material for everybody’s sheets and reads each sheet’s normal rows', () => {
  const { params, seed, outfit } = CAST.girl, face = new THREE.Texture(), other = new THREE.Texture();
  const scarf = create(params, seed, 'npc', { outfit, face });
  const coat = create(params, seed, 'npc', { outfit: { ...outfit, scarf: null }, face: other });
  const slots = [scarf, coat].map((h) => h.meshes.find((m): m is THREE.Mesh => m instanceof THREE.Mesh && m.name === 'cloth')!);
  expect(scarf.clothGPU!.rows).not.toBe(coat.clothGPU!.rows);
  expect(slots[0].material).toBe(slots[1].material);
  // skin, clothes and heads too; the face painted on it is a person's own, and so is an age
  const part = (h: Hero, name: string) => h.meshes.find((m) => m.name === name) as THREE.Mesh;
  expect(part(scarf, 'gear').material).toBe(part(coat, 'gear').material); expect(part(scarf, 'head').material).toBe(part(coat, 'head').material);
  expect([scarf, coat].map((h) => (part(h, 'head').userData.own as { face?: THREE.Texture }).face)).toEqual([face, other]); expect((part(scarf, 'head').userData.own as { face?: THREE.Texture }).face).toBe(face);
  const old = create({ ...params, age: 78 }, seed, 'npc', { outfit, face }), age = (h: Hero): number => (part(h, 'skin').userData.own as { age: { value: number } }).age.value;
  expect(part(old, 'skin').material).toBe(part(scarf, 'skin').material); expect(age(old)).toBe(1); expect(age(scarf)).toBe(0);

  const offset = ClothGPU.anybody().normalRow, frame = new THREE.NodeFrame();
  for (const [i, body] of [coat, scarf].entries()) {
    frame.object = slots[1 - i];
    offset.update(frame);
    expect(offset.value).toBe(body.clothGPU!.rows);
  }
});

it('says where the cloth was in the last picture: its own, once, and not somebody else’s', () => {
  const { params, seed, outfit } = CAST.girl, face = new THREE.Texture(), two = [0, 1].map(() => create(params, seed, 'npc', { outfit, face }));
  const slot = (h: Hero) => h.meshes.find((m): m is THREE.Mesh => m instanceof THREE.Mesh && m.name === 'cloth')!;
  const st = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' as const };
  const turn = (h: Hero, facing: number) => h.update(DT, { ...st, facing });
  for (const h of two) turn(h, 0);
  const g = two[1].clothGPU!, places = () => g.data.slice(0, g.cols * g.rows * 4), was = () => g.data.slice(g.cols * g.rows * 8);
  const before = places(); turn(two[1], 0.3);
  const rows = was(), now = places(); let moved = 0;
  for (let i = 0; i < before.length; i += 4) { for (const k of [0, 1, 2]) expect(rows[i + k]).toBe(before[i + k]); moved = Math.max(moved, Math.hypot(now[i] - before[i], now[i + 1] - before[i + 1], now[i + 2] - before[i + 2])); }
  expect(moved).toBeGreaterThan(0.005); // (a turn like that throws it about)
  // drawn on the second, the one material reads the second's sheet, wherever it reads one
  const lent = ClothGPU.anybody() as unknown as { reads: THREE.TextureNode[]; wasRow: THREE.UniformNode<'int', number> }, frame = new THREE.NodeFrame();
  expect(lent.reads.length).toBeGreaterThan(11);
  frame.object = slot(two[1]); for (const n of lent.reads) { n.update(frame); expect(n.value).toBe(g.tex); }
  // moved in the picture after it was laid out, in all its passes; and still in the next, if nobody laid it out again
  const down = (picture: number) => { frame.frameId = picture; lent.wasRow.update(frame); return lent.wasRow.value; };
  expect([down(7), down(7), down(8)]).toEqual([g.rows * 2, g.rows * 2, 0]);
  turn(two[1], 0.6); expect(down(9)).toBe(g.rows * 2);
});

it('lights every face of the cloth, its fringe too, from the side one sees it from', () => {
  const h = create(CAST.girl.params, CAST.girl.seed, 'npc', { outfit: CAST.girl.outfit, face: new THREE.Texture() }), g = (h.meshes.find((m) => m.name === 'cloth') as THREE.Mesh).geometry, at = g.attributes.aCloth, slope = g.attributes.aSlope, ix = g.index!;
  // (which way a triangle turns, laid flat by column and by row, the fringe hanging on below: that says whose side it is)
  const flat = (i: number): [number, number] => [at.getX(i), at.getY(i) + at.getW(i) * 20]; let threads = 0;
  for (let k = 0; k < ix.count; k += 3) {
    const v = [0, 1, 2].map((j) => ix.getX(k + j)), sides = new Set(v.map((i) => slope.getZ(i))); if (sides.size > 1) continue; // (the closed edges join both)
    const [a, b, c] = v.map(flat), turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(turn) < 1e-7) continue;
    expect(-Math.sign(turn)).toBe(slope.getZ(v[0])); if (v.some((i) => at.getW(i) > 0)) threads++;
  }
  expect(threads).toBeGreaterThan(20);
});

/** Measure the skirt as it is now and keep the worst of each thing. */
function look(h: Hero, w: Worst) {
  const p = h.sim.patches.find((q) => q.spec.name === 'skirt');
  if (!p) return;
  const { cols, rows, skin } = p.spec, P = p.pos, G = p.goal;
  const d = (a: number, b: number) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
  for (let c = 0; c < cols; c++) {
    // sewn on: the top row is where the belt is
    w.pin = Math.max(w.pin, Math.hypot(P[c * 3] - G[c * 3], P[c * 3 + 1] - G[c * 3 + 1], P[c * 3 + 2] - G[c * 3 + 2]));
    // its own length: no particle is further from the belt than the cloth between them is long
    for (let r = 1; r < rows; r++) w.long = Math.max(w.long, d(r * cols + c, c) / p.lenTop[r * cols + c]);
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c;
    if (r + 1 < rows) w.row = Math.max(w.row, d(i, i + cols) / p.lenV[i]);
    if (c + 1 < cols) w.side = Math.max(w.side, d(i, i + 1) / p.lenU[i]);
    // whole: no particle is under the surface of a leg or the pelvis, where the body would show through
    if (r > 0) for (const cp of h.sim.caps) {
      if (!(cp.group & p.spec.collide)) continue;
      const ax = cp.b.x - cp.a.x, ay = cp.b.y - cp.a.y, az = cp.b.z - cp.a.z, ll = ax * ax + ay * ay + az * az;
      let u = ll > 0 ? ((P[i * 3] - cp.a.x) * ax + (P[i * 3 + 1] - cp.a.y) * ay + (P[i * 3 + 2] - cp.a.z) * az) / ll : 0;
      u = Math.min(1, Math.max(0, u));
      const q = Math.hypot(P[i * 3] - cp.a.x - ax * u, P[i * 3 + 1] - cp.a.y - ay * u, P[i * 3 + 2] - cp.a.z - az * u);
      w.inside = Math.max(w.inside, cp.r + skin * 0.5 - q);
    }
  }
}

/** Siu Ling's turn on the stairs: she stands facing down them, spins round and runs up at 4.2 m/s. */
function whip(h: Hero, w: Worst) {
  const st: HeroState = idleState();
  const x = -7.0;
  let z = 2.7, facing = Math.PI, v = 0;
  for (let i = 0; i < 150; i++) {
    if (i * DT > 0.5) { facing = Math.max(0, facing - 14 * DT); v = Math.min(4.2, v + 12 * DT); z += v * DT; }
    st.pos = { x, y: ground(x, z), z }; st.facing = facing; st.vel = { x: 0, y: 0, z: v };
    h.update(DT, st);
    if (i > 20) look(h, w);
  }
}

/** [a row's length, a column's width, a particle's distance from the belt] as a ratio of the cut, then millimetres of body through the cloth. */
const LIMIT: Record<string, [number, number, number, number]> = { hero: [3.6, 5, 1.8, 42], heroPhone: [1.9, 2.9, 1.6, 32], npc: [2.5, 2.9, 1.7, 44] };

describe('the coat skirt', () => {
  for (const tier of ['hero', 'heroPhone', 'npc'] as Tier[]) for (const who of ['courier', 'grandpa', 'girl']) {
    const r = CAST[who];
    it(`stays sewn on, near its length and whole on ${who} (${tier})`, () => {
      const h = create(r.params, r.seed, tier, { outfit: r.outfit });
      h.ground = (x, z) => ground(x, z);
      const all = worst();
      let ms = 0, n = 0, usual = 0, un = 0;
      for (const sc of GAITS) {
        const d = new Driver(), w = worst();
        d.set(sc);
        for (let i = 0; i < 4 * 60; i++) { d.step(DT); h.update(DT, d.st); ms += h.lastMs; n++; if (i > 20) look(h, w); }
        for (const k of KEYS) all[k] = Math.max(all[k], w[k]);
        if (sc === 'walk' || sc === 'run') { usual = Math.max(usual, w.row); un = Math.max(un, w.inside); }
      }
      whip(h, all);
      console.log(`${tier.padEnd(9)} ${who.padEnd(8)} row ${all.row.toFixed(2)}  side ${all.side.toFixed(2)}  from belt ${all.long.toFixed(2)}  body through ${(all.inside * 1000).toFixed(0)} mm  (walk and run: row ${usual.toFixed(2)}, ${(un * 1000).toFixed(0)} mm)  ${(ms / n).toFixed(2)} ms a frame`);
      const [row, side, long, mm] = LIMIT[tier];
      expect(all.pin).toBeLessThan(1e-4);
      expect(all.row).toBeLessThan(row);
      expect(all.side).toBeLessThan(side);
      expect(all.long).toBeLessThan(long);
      expect(all.inside * 1000).toBeLessThan(mm);
      // walking and running, which is most of the game, it is simply right
      expect(usual).toBeLessThan(1.35);
      // (grandpa's long coat on the phone's coarse cloth is the worst of them at 21 mm, as he leans into the start of a run:
      // it was 19 before he leaned at all; everybody else is under 12, and on the full cloth under 3)
      expect(un * 1000).toBeLessThan(22);
    });
  }
});

describe('the scarf\'s tail', () => {
  for (const tier of ['hero', 'heroPhone'] as Tier[]) it(`hangs behind the Courier whatever he does: its end never comes round to lie on his front (${tier})`, () => {
    const r = CAST.courier, h = create(r.params, r.seed, tier, { outfit: r.outfit });
    h.ground = (x, z) => ground(x, z);
    const p = h.sim.patches.find((q) => q.spec.name === 'scarf')!, { cols, rows } = p.spec;
    expect(p.spec.ahead).toBeDefined();
    /** how far in front of the chest's own place the furthest of the tail's lower half is, along the way the chest faces on the ground */
    const front = (): number => {
      const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
      let most = -Infinity;
      for (let row = rows >> 1; row < rows; row++) for (let c = 0; c < cols; c++) { const i = (row * cols + c) * 3; most = Math.max(most, (p.pos[i] - p.at.x) * fx + (p.pos[i + 2] - p.at.z) * fz); }
      return most;
    };
    let worst = -Infinity;
    for (const sc of ['idle', 'walk', 'run', 'startstop', 'turn', 'circle', 'stairs', 'dodge'] as Scenario[]) {
      const d = new Driver();
      d.set(sc);
      for (let i = 0; i < 4 * 60; i++) { d.step(DT); h.update(DT, d.st); if (i > 20) worst = Math.max(worst, front()); }
    }
    // the move that put it there: up a few steps, then round on the heel to look back, and stand
    const st: HeroState = { ...idleState(), pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 1.4 } };
    for (let i = 0; i < 90; i++) { st.pos.z += 1.4 * DT; h.update(DT, st); }
    st.vel.z = 0;
    for (let i = 0; i < 40; i++) { st.facing += Math.PI / 40; h.update(DT, st); worst = Math.max(worst, front()); }
    for (let i = 0; i < 180; i++) { h.update(DT, st); worst = Math.max(worst, front()); }
    // behind the middle of the chest: a hand hangs 5 cm in front of it
    expect(worst).toBeLessThan(-0.02);
  });
});
