// The close pictures of a talk: in every talk of every quest, from wherever round them the hero may stand, at three sizes.
// What is true of each of them is worked out here again, apart from the lens's own reckoning.
import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import RAPIER from '@dimforge/rapier3d-compat';
import type { Vec } from '../../src/core/hook';
import { G_PLATFORM, G_VEIL, G_WORLD, Physics } from '../../src/core/physics';
import { Folk } from '../../src/game/folk';
import { testSave } from '../../src/game/state';
import { APART, FACE, OPENS, TalkLens, spot, type Pose, type Talk, type View } from '../../src/game/talk-lens';
import { M } from '../../src/metrics';
import { MAIN } from '../../src/quests/main';
import type { PersonId } from '../../src/quests/people';
import { SIDES } from '../../src/quests/sides';
import { tallOf } from '../../src/town/game';
import { beginSunny } from './sunny';

const SIZES = [['402x874', 402, 874], ['874x402', 874, 402], ['1440x900', 1440, 900]] as const;
const ALL = G_WORLD | G_PLATFORM | G_VEIL;
const eyes = (p: Vec, to: Vec, up: number): Vec => { const d = Math.hypot(to.x - p.x, to.z - p.z); return { x: p.x + ((to.x - p.x) / d) * 0.06, y: p.y + up, z: p.z + ((to.z - p.z) / d) * 0.06 }; };

it('a face that speaks fills the picture, with nobody and nothing before it', async () => {
  await beginSunny(1);
  const s = await beginSunny('close', { save: testSave('everyone-looks-up')! }), { nav, log } = s.game, phys = s.game.fight.phys, save = log.save, talks: { name: string; to: PersonId; bodies: Folk }[] = [], done: string[] = [];
  const held = (p: Vec): boolean => !!phys.world.intersectionWithShape(p, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Ball(M.lensRadius - 0.02), undefined, (0xffff << 16) | ALL);
  for (const q of [...MAIN, ...SIDES]) {
    for (const [n, step] of q.steps.entries()) { save.done = [...done]; save.on = { [q.id]: n }; if (step.goal.do === 'talk') talks.push({ name: `${q.id} ${n}`, to: step.goal.to, bodies: new Folk(log, nav) }); }
    if (q.main) done.push(q.id);
  }
  const lens = new TalkLens(phys), bad: string[] = [], got = new Map<string, number[]>();
  for (const t of talks) {
    const a = t.bodies.of(t.to).pos;
    if (a.y < -100) continue;
    for (let i = 0; i < 12; i++) for (const r of [1.3, 1.9, 2.6]) {
      const x = a.x + Math.sin((i / 12) * 2 * Math.PI) * r, z = a.z + Math.cos((i / 12) * 2 * Math.PI) * r, h = nav.nearest({ x, y: a.y, z }, 0.25);
      if (!h || Math.abs(h.y - a.y) > 0.8 || Math.hypot(h.x - a.x, h.z - a.z) < 0.9 || !nav.lineClear(a, h)) continue;
      const others = t.bodies.bodies.filter((b) => b.person.id !== t.to && Math.hypot(b.pos.x - a.x, b.pos.y - a.y, b.pos.z - a.z) < 14).map((b) => b.pos);
      const talk: Talk = { id: t.to, others, choices: false, brief: false, speaks: 'who', who: { feet: a, eyes: eyes(a, h, (tallOf(t.to) ?? 1.68) * 0.93) }, hero: { feet: h, eyes: eyes(h, a, 1.5) } };
      for (const [size, w, hgt] of SIZES) for (const v of ['both', 'who', 'hero'] as View[]) {
        const key = `${size} ${v}`, p = lens.plan(v, talk, w / hgt), c = got.get(key) ?? [0, 0]; got.set(key, c); c[1]++;
        if (!p) continue;
        c[0]++;
        const say = (why: string): void => { bad.push(`${key} ${t.name} ${t.to} from ${h.x.toFixed(1)}, ${h.y.toFixed(1)}, ${h.z.toFixed(1)}: ${why}`); };
        const who = v === 'hero' ? talk.hero : talk.who, e = p.eye, f = who.eyes, d = Math.hypot(f.x - e.x, f.y - e.y, f.z - e.z), at = spot(p, f, w / hgt), px = (FACE / (2 * d * Math.tan((p.fov * Math.PI) / 360))) * hgt;
        if (held(e)) say('the lens is in a wall');
        if (phys.cast(e.x, e.y, e.z, (f.x - e.x) / d, (f.y - e.y) / d, (f.z - e.z) / d, d - 0.12, ALL)) say('a wall before the face');
        for (const b of [talk.hero.feet, talk.who.feet, ...others]) if (Math.hypot(b.x - e.x, b.z - e.z) < 0.55 && Math.abs(b.y - a.y) < 2) say('the lens is in somebody');
        for (const b of [v === 'hero' ? talk.who.feet : talk.hero.feet, ...others]) for (let k = 1; k < 60; k++) { const q = k / 60, y = e.y + (f.y - e.y) * q - b.y; if (y > 0 && y < 1.75 && Math.hypot(e.x + (f.x - e.x) * q - b.x, e.z + (f.z - e.z) * q - b.z) < 0.28) { say('somebody before the face'); break; } }
        if (v !== 'both' && (px < 80 || Math.abs(at.y - 1 / 3) > 0.05 || Math.abs(at.x) > 0.5)) say(`${px.toFixed(0)} px, eyes at ${at.x.toFixed(2)}, ${at.y.toFixed(2)}`);
        if (v === 'both' && (px < 24 || Math.abs(at.x) > 0.9 || Math.abs(spot(p, talk.hero.eyes, w / hgt).x) > 0.9)) say(`both: ${px.toFixed(0)} px at ${at.x.toFixed(2)}`);
      }
    }
  }
  console.info(`${talks.length} talks`, [...got].map(([k, [n, of]]) => `${k}: ${n} of ${of}`), bad.length, bad.slice(0, 12));
  expect(bad).toEqual([]);
  for (const [k, [n, of]] of got) expect(n / of, k).toBeGreaterThan(0.9);
}, 240000);

it('cuts no oftener than it may, opens and chooses on both, and gives the camera back', async () => {
  await beginSunny(1);
  const s = await beginSunny('cuts'), phys = s.game.fight.phys, h = { ...s.hero.pos }, a = s.game.nav.nearest({ x: h.x + 2, y: h.y, z: h.z }, 1)!, cam = new SpringCamera(phys), lens = new TalkLens(phys), cuts: number[] = [];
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
