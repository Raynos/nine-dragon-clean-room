// The close pictures of a talk (game/talk-lens.ts), on plain ground: from wherever round somebody he may stand, in eight sorts of
// place, on three screens. What is true of each picture is worked out here again, apart from the lens's own reckoning.
import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import RAPIER from '@dimforge/rapier3d-compat';
import type { Vec } from '../../src/core/hook';
import { type BoxCol, G_PLATFORM, G_VEIL, G_WORLD, Physics } from '../../src/core/physics';
import { APART, FACE, OPENS, TalkLens, spot, type Pose, type Talk, type View } from '../../src/game/talk-lens';
import { M } from '../../src/metrics';
import { box, rig } from '../bot';

const SIZES = [['402x874', 402, 874], ['874x402', 874, 402], ['1440x900', 1440, 900]] as const;
const ALL = G_WORLD | G_PLATFORM | G_VEIL, FLOOR = 50.02;
const eyes = (p: Vec, to: Vec, up: number): Vec => { const d = Math.hypot(to.x - p.x, to.z - p.z); return { x: p.x + ((to.x - p.x) / d) * 0.06, y: p.y + up, z: p.z + ((to.z - p.z) / d) * 0.06 }; };

/** they stand in the middle, on a floor at 50 m. `others`: who else stands about; `tall`: of whoever speaks (m) */
const wall = (x: number, y: number, z: number, hx: number, hy: number, hz: number): BoxCol => box(x, 50 + y, z, hx, hy, hz);
const PLACES: Record<string, { walls: BoxCol[]; others?: [number, number][]; tall?: number }> = {
  'an open square': { walls: [] },
  'an open square, with a child': { walls: [], tall: 1.25 },
  'in a crowd': { walls: [], others: [[1.6, -1.2], [-1.8, -0.9], [0.3, 2.9], [-2.6, 1.7], [2.9, 1.1], [-0.6, -2.4]] },
  'with their back to a wall': { walls: [wall(0, 2, -0.8, 6, 2, 0.2)] },
  'behind a counter': { walls: [wall(0, 0.5, 0.75, 1.6, 0.5, 0.25), wall(0, 1.6, -1.3, 2, 1.6, 0.2)] },
  'in a lane 3 m wide': { walls: [wall(-1.7, 2.5, 0, 0.2, 2.5, 12), wall(1.7, 2.5, 0, 0.2, 2.5, 12)] },
  'in a room 6 m square, under a roof': { walls: [wall(-3.2, 1.4, 0, 0.2, 1.4, 3.4), wall(3.2, 1.4, 0, 0.2, 1.4, 3.4), wall(0, 1.4, -3.2, 3.4, 1.4, 0.2), wall(0, 1.4, 3.2, 3.4, 1.4, 0.2), wall(0, 2.9, 0, 3.4, 0.1, 3.4)] },
  'among posts': { walls: [wall(-1.4, 1.5, 1.2, 0.12, 1.5, 0.12), wall(1.3, 1.5, 1.5, 0.12, 1.5, 0.12), wall(1.5, 1.5, -1.2, 0.12, 1.5, 0.12), wall(-1.2, 1.5, -1.6, 0.12, 1.5, 0.12)] },
};

it('a face that speaks fills the picture, with nobody and nothing before it', async () => {
  const bad: string[] = [], got = new Map<string, number[]>(), none = new Map<string, string[]>(); let spots = 0;
  for (const [name, { walls, others: about = [], tall = 1.68 }] of Object.entries(PLACES)) {
    const { phys } = await rig(walls), lens = new TalkLens(phys), a: Vec = { x: 0, y: FLOOR, z: 0 }, others = about.map(([x, z]): Vec => ({ x, y: FLOOR, z }));
    const held = (p: Vec, r: number): boolean => !!phys.world.intersectionWithShape(p, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Ball(r), undefined, (0xffff << 16) | ALL);
    for (let i = 0; i < 12; i++) for (const r of [1.3, 1.9, 2.6]) {
      const h: Vec = { x: Math.sin((i / 12) * 2 * Math.PI) * r, y: FLOOR, z: Math.cos((i / 12) * 2 * Math.PI) * r };
      // (he can stand there, and nobody else does; and the two see each other)
      if (held({ ...h, y: h.y + 0.6 }, 0.4) || others.some((o) => Math.hypot(o.x - h.x, o.z - h.z) < 0.7) || phys.cast(0, FLOOR + 1.5, 0, h.x / r, 0, h.z / r, r, ALL)) continue;
      spots++;
      const talk: Talk = { id: 'them', others, choices: false, brief: false, speaks: 'who', who: { feet: a, eyes: eyes(a, h, tall * 0.93) }, hero: { feet: h, eyes: eyes(h, a, 1.5) } };
      for (const [size, w, hgt] of SIZES) for (const v of ['both', 'who', 'hero'] as View[]) {
        const key = `${size} ${v}`, p = lens.plan(v, talk, w / hgt), c = got.get(key) ?? [0, 0]; got.set(key, c); c[1]++;
        if (!p) { none.set(`${key}, ${name}`, [...(none.get(`${key}, ${name}`) ?? []), `${h.x.toFixed(1)}, ${h.z.toFixed(1)}`]); continue; }
        c[0]++;
        const say = (why: string): void => { bad.push(`${key}, ${name}, he at ${h.x.toFixed(1)}, ${h.z.toFixed(1)}: ${why}`); };
        const who = v === 'hero' ? talk.hero : talk.who, e = p.eye, f = who.eyes, d = Math.hypot(f.x - e.x, f.y - e.y, f.z - e.z), at = spot(p, f, w / hgt), px = (FACE / (2 * d * Math.tan((p.fov * Math.PI) / 360))) * hgt;
        if (held(e, M.lensRadius - 0.02)) say('the lens is in a wall');
        if (phys.cast(e.x, e.y, e.z, (f.x - e.x) / d, (f.y - e.y) / d, (f.z - e.z) / d, d - 0.12, ALL)) say('a wall before the face');
        for (const b of [talk.hero.feet, talk.who.feet, ...others]) if (Math.hypot(b.x - e.x, b.z - e.z) < 0.55 && Math.abs(b.y - a.y) < 2) say('the lens is in somebody');
        for (const b of [v === 'hero' ? talk.who.feet : talk.hero.feet, ...others]) for (let k = 1; k < 60; k++) { const q = k / 60, y = e.y + (f.y - e.y) * q - b.y; if (y > 0 && y < 1.75 && Math.hypot(e.x + (f.x - e.x) * q - b.x, e.z + (f.z - e.z) * q - b.z) < 0.28) { say('somebody before the face'); break; } }
        if (v !== 'both' && (px < 80 || Math.abs(at.y - 1 / 3) > 0.05 || Math.abs(at.x) > 0.5)) say(`${px.toFixed(0)} px, eyes at ${at.x.toFixed(2)}, ${at.y.toFixed(2)}`);
        if (v === 'both' && (px < 24 || Math.abs(at.x) > 0.9 || Math.abs(spot(p, talk.hero.eyes, w / hgt).x) > 0.9)) say(`both: ${px.toFixed(0)} px at ${at.x.toFixed(2)}`);
      }
    }
    phys.world.free();
  }
  console.info(`${spots} spots`, [...got].map(([k, [n, of]]) => `${k}: ${n} of ${of}`), bad.length, bad.slice(0, 12), 'none:', [...none].filter(([, at]) => at.length < 9).map(([k, at]) => `${k}: ${at.join('; ')}`));
  expect(spots).toBeGreaterThan(150);
  expect(bad).toEqual([]);
  // Each of them alone is always found. Both together too, but for two spots in the lane and, on a wide screen, four of 36 in the
  // small room. On an upright phone the small room still has no picture of both, from any spot.
  const SMALL = 'in a room 6 m square, under a roof', UPRIGHT = `402x874 both, ${SMALL}`;
  for (const [k, [n, of]] of got) if (!k.endsWith('both')) expect(n, k).toBe(of);
  for (const [k, at] of none) if (k !== UPRIGHT) expect(at.length, `${k}: none for him at ${at.join('; ')}`).toBeLessThanOrEqual(k.endsWith(SMALL) ? 4 : 2);
  expect(none.get(UPRIGHT)?.length, 'upright, the small room has a picture of both now: take its exception out').toBe(36);
}, 240000);

it('cuts no oftener than it may, opens and chooses on both, and gives the camera back', async () => {
  const { phys } = await rig([]), h = { x: 0, y: FLOOR, z: 0 }, a = { x: 2, y: FLOOR, z: 0 }, cam = new SpringCamera(phys), lens = new TalkLens(phys), cuts: number[] = [];
  const talk: Talk = { id: 'chow', others: [], choices: false, brief: false, speaks: 'who', who: { feet: a, eyes: eyes(a, h, 1.56) }, hero: { feet: h, eyes: eyes(h, a, 1.5) } }, aspect = 402 / 874;
  let t = 0, last: Pose | null = null, was = 0; const seen = new Set<string>();
  const run = (secs: number, change: Partial<Talk> | null): void => { for (let i = 0; i < secs * 30; i++, t += 1 / 30) { cam.update(1 / 30, h, aspect); lens.update(1 / 30, change && Object.assign(talk, change), cam, aspect); if (lens.cuts !== was) { was = lens.cuts; if (was) cuts.push(t); } seen.add(lens.view); last = lens.pose ?? last; } };
  run(OPENS - 0.1, {}); expect(lens.view).toBe('both');
  run(1, {}); expect(lens.view).toBe('who');
  // (somebody who taps through it as fast as they can)
  for (let i = 0; i < 40; i++) run(0.3, { speaks: i % 2 ? 'who' : 'hero' });
  expect(seen).toEqual(new Set(['both', 'who', 'hero']));
  run(APART + 0.1, { choices: true }); expect(lens.view).toBe('both');
  run(2, null); expect(lens.on).toBe(false);
  expect(cuts.length).toBeGreaterThan(3);
  for (let i = 1; i < cuts.length; i++) expect(cuts[i] - cuts[i - 1]).toBeGreaterThan(APART - 0.05);
  const eye = { ...cam.eye }; cam.update(1 / 30, h, aspect); expect(Math.hypot(eye.x - cam.eye.x, eye.y - cam.eye.y, eye.z - cam.eye.z)).toBeLessThan(0.1);
  // one line and no more is not worth a cut
  run(5, { speaks: 'who', choices: false, brief: true }); expect(lens.cuts).toBe(0);
}, 120000);

it('holds the listening portrait through a choice and the first reply on every screen', async () => {
  const phys = await Physics.create();
  const h = { x: -104, y: 250.03, z: -28.5 },
    a = { x: -103.25, y: 250.03, z: -27.05 };
  const bad: string[] = [];
  for (const [name, width, height] of SIZES)
    for (const pace of [0.27, 0.34, 0.395, 0.44, 0.53, 0.77, 0.91, 1.28, 2.18, 2.69, 4.6]) {
      const cam = new SpringCamera(phys),
        lens = new TalkLens(phys),
        aspect = width / height;
      const talk: Talk = {
        id: 'shan',
        others: [],
        choices: false,
        brief: false,
        speaks: 'who',
        who: { feet: a, eyes: eyes(a, h, 1.63) },
        hero: { feet: h, eyes: eyes(h, a, 1.6) },
      };
      const show = (seconds: number) => {
        for (let i = 0; i < seconds * 30; i++) {
          cam.update(1 / 30, h, aspect);
          lens.update(1 / 30, talk, cam, aspect);
        }
      };
      for (const [i, who] of ['who', 'hero', 'who', 'hero', 'who', 'hero', 'who', 'who', 'hero', 'who', 'hero', 'who'].entries()) {
        talk.speaks = who === 'who' ? 'who' : 'hero';
        talk.reaction = i >= 10;
        show(pace);
      }
      talk.choices = true;
      show(0.35);
      const cuts = lens.cuts;
      if (lens.view !== 'who') bad.push(name + ' at ' + pace + ' = ' + lens.view);
      show(4);
      expect(lens.view).toBe('who');
      const p = { eye: cam.eye, yaw: cam.look.yaw, pitch: cam.look.pitch, fov: cam.fov };
      const eye = spot(p, talk.who.eyes, aspect),
        chin = spot(p, { ...talk.who.eyes, y: talk.who.eyes.y - 0.128 }, aspect);
      expect(Math.abs(eye.x)).toBeLessThan(0.23);
      expect(eye.y).toBeGreaterThan(0.31);
      expect(chin.y).toBeGreaterThan(-0.15);
      talk.choices = false;
      talk.speaks = 'hero';
      show(0.8);
      if (lens.cuts !== cuts) bad.push(name + ' at ' + pace + ' changed');
      expect(lens.view).toBe('who');
    }
  phys.world.free();
  expect(bad).toEqual([]);
}, 30000);

it('turns to whoever else of them has the word, also when it knows them as things and not by a name', async () => {
  const { phys } = await rig([]), lens = new TalkLens(phys), h: Vec = { x: 0, y: FLOOR, z: 2 }, sees = { eye: { x: 0, y: FLOOR + 2, z: 5 }, look: { yaw: 0, pitch: 0 }, yaw: 0, fov: 55, roll: 0 };
  const says = (id: object, x: number, choices: boolean): number => { const a: Vec = { x, y: FLOOR, z: 0 }; for (let i = 0; i < 240; i++) lens.update(1 / 60, { id, others: [], choices, brief: false, speaks: 'who', who: { feet: a, eyes: eyes(a, h, 1.55) }, hero: { feet: h, eyes: eyes(h, a, 1.5) } }, { ...sees, eye: { ...sees.eye }, look: { ...sees.look } }, 1.6); return lens.pose!.yaw; };
  const one = { is: 'one' }, two = { is: 'the other' }, first = says(one, -0.6, false), then = says(two, 0.9, false); expect(Math.abs(then - first)).toBeGreaterThan(0.2);
});
