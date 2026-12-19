// Whoever speaks is seen to speak: in every talk of every quest, and with whoever has something to say by the way, from
// wherever round them the hero may stand when it begins, on a phone held either way and on a desktop.
import { expect, it } from 'vitest';
import { SpringCamera } from '../../src/actors/camera';
import type { Vec } from '../../src/core/hook';
import { G_PLATFORM, G_VEIL, G_WORLD } from '../../src/core/physics';
import { Folk } from '../../src/game/folk';
import { testSave } from '../../src/game/state';
import { TalkCam } from '../../src/game/talk-cam';
import { M } from '../../src/metrics';
import { words } from '../../src/quests/words';
import { MAIN } from '../../src/quests/main';
import { PEOPLE, type PersonId } from '../../src/quests/people';
import { SIDES } from '../../src/quests/sides';
import type { Beat, LineRef } from '../../src/quests/types';
import { tallOf } from '../../src/town/game';
import { inSolid } from '../combat/seen';
import { beginSunny, type Sunny } from './sunny';

const SIZES = [['402x874', 402 / 874], ['874x402', 874 / 402], ['1440x900', 1440 / 900]] as const;
/** everybody who says something in it */
const lines = (b: Beat): LineRef[] => (typeof b === 'string' ? [b] : 'if' in b ? [...b.say, ...(b.or ?? [])].flatMap(lines) : b.choose.flatMap((c) => [c.say, ...(c.then ?? []).flatMap(lines)]));
const speakers = (say: readonly Beat[]): PersonId[] => say.flatMap(lines).map((l) => PEOPLE.find((p) => p.id === words(l).who)?.id).filter((x): x is PersonId => !!x);

/** How much of a face is in the picture with nothing before it, worked out apart from the camera's own reckoning: [0 to 1], and what is wrong */
function faceSeen(cam: SpringCamera, s: Sunny, aspect: number, hero: Vec, at: Vec, tall: number): { share: number; why: string } {
  const e = cam.eye, { yaw, pitch } = cam.look, f = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)], r = [Math.cos(yaw), 0, -Math.sin(yaw)], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const tv = Math.tan((cam.fov * Math.PI) / 360), c = at.y + tall * 0.93, why = new Set<string>(); let ok = 0, n = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    if (i && j) continue;
    n++;
    const p = [at.x + r[0] * i * 0.08 - e.x, c + j * 0.1 - e.y, at.z + r[2] * i * 0.08 - e.z], on = (v: number[]): number => p[0] * v[0] + p[1] * v[1] + p[2] * v[2], ahead = on(f), x = on(r) / (ahead * tv * aspect), y = on(u) / (ahead * tv);
    if (ahead < 0.1 || Math.abs(x) > 0.9 || y > 0.95 || y < (aspect < 1 ? -0.4 : -0.1)) { why.add(`at ${x.toFixed(2)}, ${y.toFixed(2)} of the picture`); continue; }
    let hid = false;
    if (cam.heroShown) for (let k = 1; k < 80 && !hid; k++) {
      const t = k / 80, up = e.y + p[1] * t - hero.y, off = Math.hypot(e.x + p[0] * t - hero.x, e.z + p[2] * t - hero.z);
      hid = up > 0 && up < 1.9 && off < (up > 1.55 ? 0.38 : 0.3);
    }
    if (hid) { why.add('behind the hero'); continue; }
    const d = Math.hypot(p[0], p[1], p[2]);
    if (s.game.fight.phys.cast(e.x, e.y, e.z, p[0] / d, p[1] / d, p[2] / d, d - 0.1, G_WORLD | G_PLATFORM | G_VEIL)) { why.add('behind a wall'); continue; }
    ok++;
  }
  return { share: ok / n, why: [...why].join('; ') };
}

it('every face that speaks is clear of the hero, the walls and the words', async () => {
  await beginSunny(1);
  const s = await beginSunny('talks', { save: testSave('everyone-looks-up')! }), { nav, log } = s.game, phys = s.game.fight.phys, save = log.save;
  const talks: { name: string; to: PersonId; who: PersonId[]; bodies: Folk }[] = [];
  const done: string[] = [];
  for (const q of [...MAIN, ...SIDES]) {
    for (const [n, step] of q.steps.entries()) {
      save.done = [...done]; save.on = { [q.id]: n };
      const g = step.goal;
      if (g.do === 'talk') talks.push({ name: `${q.id} ${n}`, to: g.to, who: [...new Set([g.to, ...speakers(g.say)])], bodies: new Folk(log, nav) });
      if (g.do === 'shop') talks.push({ name: `${q.id} ${n} shop`, to: g.to, who: [g.to], bodies: new Folk(log, nav) });
    }
    if (q.main) done.push(q.id);
  }
  save.done = []; save.on = {};
  const first = new Folk(log, nav);
  for (const p of PEOPLE) if (p.chat.length) talks.push({ name: `${p.id} by the way`, to: p.id, who: [p.id], bodies: first });
  const sum = new Map(SIZES.map(([name]) => [name, { n: 0, clear: 0, solid: 0 }])), bad: string[] = [], none: string[] = [];
  for (const t of talks) {
    const a = t.bodies.of(t.to).pos;
    if (a.y < -100) continue;
    const spots: Vec[] = [];
    for (let i = 0; i < 12; i++) for (const r of [1.2, 2, 2.8]) {
      const x = a.x + Math.sin((i / 12) * 2 * Math.PI) * r, z = a.z + Math.cos((i / 12) * 2 * Math.PI) * r, p = nav.nearest({ x, y: a.y, z }, 0.25);
      if (p && Math.abs(p.y - a.y) < 0.8 && Math.hypot(p.x - a.x, p.z - a.z) > 0.9 && nav.lineClear(a, p)) spots.push(p);
    }
    if (!spots.length) { none.push(t.name); continue; }
    for (const [size, aspect] of SIZES) {
      const n = sum.get(size)!;
      for (const h of spots) for (const id of t.who) {
        const b = t.bodies.of(id).pos, tall = tallOf(id) ?? 1.66;
        if (Math.hypot(b.x - h.x, b.y - h.y, b.z - h.z) > 9) continue; // (they call from farther off)
        const cam = new SpringCamera(phys), talk = new TalkCam(cam, phys);
        cam.yaw = Math.atan2(h.x - a.x, h.z - a.z);
        for (let i = 0; i < 45; i++) { cam.shot.boom = 1; talk.update(1 / 30, id, b, h, aspect, tallOf(id)); cam.update(1 / 30, h, aspect); }
        const f = faceSeen(cam, s, aspect, h, b, tall);
        n.n++; if (inSolid(cam, phys)) n.solid++;
        if (f.share >= 0.99) n.clear++; else bad.push(`${size} ${t.name} ${id} from ${h.x.toFixed(1)}, ${h.y.toFixed(1)}, ${h.z.toFixed(1)} (${Math.hypot(b.x - h.x, b.z - h.z).toFixed(1)} m): ${f.share.toFixed(2)} ${f.why}`);
      }
    }
  }
  console.info(`${talks.length} talks; nobody can stand by ${none.join(', ') || 'none'}`, [...sum].map(([k, v]) => `${k}: ${v.clear} of ${v.n} clear, ${v.solid} in a wall`), bad.length, bad.filter((_, i) => i % Math.ceil(bad.length / 30) === 0));
  expect(none).toEqual([]);
  for (const v of sum.values()) { expect(v.solid).toBe(0); expect(v.clear / v.n).toBe(1); }
}, 240000);
