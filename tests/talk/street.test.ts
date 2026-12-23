// The talk's lens in the open stair street of mission 3, with its real walls and steps: whoever is talked to, wherever they stand, from any side he
// may come, with people about and others walking by. What is true of a picture is worked out here apart from the lens's own reckoning.
import RAPIER from '@dimforge/rapier3d-compat';
import { expect, it, vi } from 'vitest';
import { Physics, G_PLATFORM, G_VEIL, G_WORLD } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import type { Vec } from '../../src/core/hook';
import { type Other, type Seen, type Talk, TalkLens, spot } from '../../src/game/talk-lens';
import { M } from '../../src/metrics';
import { groundAt, stair } from '../../src/look/terrace/stair';

const SIZES = [['390x844', 390 / 844], ['844x390', 844 / 390], ['1280x720', 16 / 9]] as const, ALL = G_WORLD | G_PLATFORM | G_VEIL, DT = 1 / 30;
const at = (x: number, z: number): Vec => ({ x, y: groundAt(z) + 0.02, z });
/** whom he talks to: where, how high their eyes are, and who else stands there. The first two are the givers of Seven Doors; the others stand where one might: at either wall, on the steps, in the middle, at the foot */
const GIVERS: Record<string, { p: Vec; eyes?: number; others?: Other[] }> = {
  neighbour: { p: at(-3.3, 12.7), others: [at(-2.9, 11.6), at(3, 12.4), at(2.7, 11.5)] }, 'Miss Fu': { p: at(-3.5, 2.6), others: [at(-4, 1.7)] }, 'Mr Fu on his chair': { p: at(-4, 1.7), eyes: 1.2, others: [at(-3.5, 2.6)] },
  'on the upper steps': { p: at(1, 8) }, 'at the wall on the upper steps': { p: at(3.7, 7.2), others: [at(3.6, 8.4), at(3.5, 6.1)] }, 'on the landing': { p: at(0.5, 17.5), others: [at(1.7, 18), at(-0.6, 16.4)] },
  'on the lower steps': { p: at(-1.5, 26) }, 'at the wall on the lower steps': { p: at(-3.7, 25) }, 'at the foot': { p: at(3.6, 37) },
};
const eyes = (p: Vec, to: Vec, up: number): Vec => { const d = Math.hypot(to.x - p.x, to.z - p.z); return { x: p.x + ((to.x - p.x) / d) * 0.06, y: p.y + up, z: p.z + ((to.z - p.z) / d) * 0.06 }; };
const place = async (): Promise<Physics> => { const parts = await stair({ gone: 0, speed: 0, to: 0 }), phys = await Physics.create(); new Place(phys, { solids: parts.ground.solids, veils: parts.lens ?? [], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 2 } }); return phys; };

it('shows whoever speaks in the stair street, from any side, with neither wall nor anybody before the face', async () => {
  vi.stubGlobal('document', undefined); const phys = await place(), bad: string[] = [], how: Record<string, Record<string, number>> = {}; let n = 0;
  const holds = (p: Vec, r: number): boolean => !!phys.world.intersectionWithShape(p, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Ball(r), undefined, (0xffff << 16) | ALL);
  const seen = (e: Vec, q: Vec): boolean => { const x = q.x - e.x, y = q.y - e.y, z = q.z - e.z, d = Math.hypot(x, y, z); return d < 0.13 || !phys.cast(e.x, e.y, e.z, x / d, y / d, z / d, d - 0.12, ALL); };
  for (const [name, { p, eyes: up = 1.55, others = [] }] of Object.entries(GIVERS)) for (let i = 0; i < 12; i++) for (const r of [1.2, 1.9, 2.6]) {
    const x = p.x + Math.sin((i / 12) * 2 * Math.PI) * r, z = p.z + Math.cos((i / 12) * 2 * Math.PI) * r, h = at(x, z);
    // (he can stand there, nobody else does, and the two see each other)
    if (Math.abs(x) > 4 || z < 0.7 || holds({ ...h, y: h.y + 0.95 }, 0.34) || others.some((o) => Math.hypot(o.x - x, o.z - z) < 0.75) || !seen(eyes(h, p, 1.5), eyes(p, h, up))) continue;
    for (const [size, aspect] of SIZES) {
      const lens = new TalkLens(phys), cam: Seen = { eye: { x: h.x, y: h.y + 1.6, z: h.z + 2 }, look: { yaw: 0, pitch: 0 }, yaw: 0, fov: 52, roll: 0 }; n++;
      // four seconds of them, four of him, four with a choice
      for (let t = 0; t < 12; t += DT) {
        const speaks = t < 4 ? 'who' as const : t < 8 ? 'hero' as const : 'who' as const, talk: Talk = { id: name, who: { feet: p, eyes: eyes(p, h, up) }, hero: { feet: h, eyes: eyes(h, p, 1.5) }, speaks, choices: t >= 8, brief: false, others };
        cam.eye = { x: h.x, y: h.y + 1.6, z: h.z + 2 }; lens.update(DT, talk, cam, aspect);
        if (![3.9, 7.9, 11.9].some((q) => Math.abs(q - t) < DT / 2)) continue;
        const say = (why: string): void => { bad.push(`${size}, ${name}, from ${(x - p.x).toFixed(1)}, ${(z - p.z).toFixed(1)}, ${t.toFixed(0)} s, ${lens.pose?.own ? 'own eyes' : lens.view}: ${why}`); }, pose = lens.pose, key = pose?.own ? 'own eyes' : lens.view, c = how[size] ??= {}; c[key] = (c[key] ?? 0) + 1;
        if (!pose) { say('no picture'); continue; }
        const e = pose.eye, faces = pose.own || lens.view === 'who' ? [talk.who.eyes] : lens.view === 'hero' ? [talk.hero.eyes] : [talk.who.eyes, talk.hero.eyes];
        if (!pose.own && holds(e, M.lensRadius - 0.02)) say('the lens is in a wall');
        for (const f of faces) {
          const on = spot(pose, f, aspect); if (Math.abs(on.x) > 0.9 || Math.abs(on.y) > 0.95) say(`a face at ${on.x.toFixed(2)}, ${on.y.toFixed(2)}`); if (!seen(e, f)) say('a wall before a face');
          for (const b of [...others, ...(pose.own ? [] : [p, h])]) { const own = b === (f === talk.who.eyes ? p : h); if (own) continue; for (let k = 1; k < 60; k++) { const q = k / 60, y = e.y + (f.y - e.y) * q - b.y; if (y > 0 && y < 1.75 && Math.hypot(e.x + (f.x - e.x) * q - b.x, e.z + (f.z - e.z) * q - b.z) < 0.27) { say('somebody before a face'); break; } } }
        }
      }
    }
  }
  console.info(`STREET ${n} talks, ${bad.length} wrong`, JSON.stringify(how), `\n${bad.slice(0, 25).join('\n')}`); phys.world.free();
  expect(n).toBeGreaterThan(300); expect(bad).toEqual([]);
}, 60_000);

/** how long somebody who walks by stands before the face that is shown, or nearer to the lens than 0.35 m: [s in all, the longest at a time, s watched, cuts] */
async function passing(knows: boolean): Promise<[number, number, number, number]> {
  const phys = await place(); let all = 0, longest = 0, n = 0, cuts = 0;
  for (const name of ['neighbour', 'on the upper steps', 'on the landing', 'on the lower steps', 'at the foot']) for (const [size, aspect] of SIZES) for (let s = 0; s < 6; s++) {
    const p = GIVERS[name].p, side = p.x > 0 ? -1 : 1, h = at(p.x + side * 1.6 * Math.cos((s - 2.5) * 0.4), p.z + 1.6 * Math.sin((s - 2.5) * 0.4)), lens = new TalkLens(phys), cam: Seen = { eye: { x: h.x, y: h.y + 1.6, z: h.z + 2 }, look: { yaw: 0, pitch: 0 }, yaw: 0, fov: 52, roll: 0 }; void size;
    // (four of them, up and down the street, each 1.1 m from the two at least: they walk round people)
    const lanes = [-3, -1.4, 0.2, 1.8, 3.3].filter((x) => Math.min(Math.abs(x - p.x), Math.abs(x - h.x)) > 1.1), walkers = lanes.flatMap((x, i) => [0, 1].map((k) => ({ x, way: i % 2 ? 1 : -1, from: ((s * 3.7 + i * 5.3 + k * 9) % 18) - 9 }))); let run = 0;
    for (let t = 0; t < 14; t += DT) {
      const others: Other[] = walkers.map((w) => { const d = ((((w.from + w.way * 1.2 * t) + 9) % 18) + 18) % 18 - 9, q = at(w.x, Math.max(1, Math.min(44, p.z + d))); return { ...q, ...(knows && { vel: { x: 0, z: w.way * 1.2 } }) }; });
      const talk: Talk = { id: name, who: { feet: p, eyes: eyes(p, h, 1.55) }, hero: { feet: h, eyes: eyes(h, p, 1.5) }, speaks: t % 7 < 4 ? 'who' : 'hero', choices: false, brief: false, others };
      cam.eye = { x: h.x, y: h.y + 1.6, z: h.z + 2 }; lens.update(DT, talk, cam, aspect); n += DT; const e = cam.eye, f = lens.view === 'hero' ? talk.hero.eyes : talk.who.eyes;
      const hid = others.some((b) => { if (Math.hypot(b.x - e.x, b.z - e.z) < 0.35 && Math.abs(b.y - e.y + 1) < 1.2) return true; for (let k = 1; k < 40; k++) { const q = k / 40, y = e.y + (f.y - e.y) * q - b.y; if (y > 0 && y < 1.75 && Math.hypot(e.x + (f.x - e.x) * q - b.x, e.z + (f.z - e.z) * q - b.z) < 0.25) return true; } return false; });
      if (hid) { all += DT; run += DT; longest = Math.max(longest, run); } else run = 0;
    }
    cuts += lens.cuts;
  }
  phys.world.free(); return [all, longest, n, cuts];
}
it('looks ahead for whoever walks by: they are seldom before the face', async () => {
  const old = await passing(false), [all, longest, n, cuts] = await passing(true); console.info('PASSING blind', old, 'ahead', [all, longest, n, cuts]);
  expect(all / n).toBeLessThan(0.03); expect(all).toBeLessThan(old[0] * 0.6); expect(cuts / n).toBeLessThan(0.5);
}, 60_000);

it('takes the face of whoever speaks where both do not fit, and his own eyes where nothing does', async () => {
  const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number) => ({ x, y, z, hx, hy, hz, tone: 'wall' as const }), here = (w: number) => [box(0, -0.5, 0, 9, 0.5, 9), box(0, 2.9, 0, 9, 0.1, 9), ...[-1, 1].flatMap((k) => [box(k * (w + 0.2), 1.4, 0, 0.2, 1.4, 9), box(0, 1.4, k * (w + 0.2), 9, 1.4, 0.2)])];
  const runs = async (w: number, d: number, aspect: number): Promise<Set<string>> => {
    const phys = await Physics.create(); new Place(phys, { solids: here(w), veils: [], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } }); const lens = new TalkLens(phys), p = { x: 0, y: 0, z: -d / 2 }, h = { x: 0, y: 0, z: d / 2 }, got = new Set<string>();
    for (let t = 0; t < 12; t += DT) { const cam: Seen = { eye: { x: 0, y: 1.5, z: d / 2 }, look: { yaw: 0, pitch: 0 }, yaw: 0, fov: 52, roll: 0 }; lens.update(DT, { id: 1, who: { feet: p, eyes: eyes(p, h, 1.55) }, hero: { feet: h, eyes: eyes(h, p, 1.5) }, speaks: t % 6 < 3 ? 'who' : 'hero', choices: false, brief: false, others: [] }, cam, aspect); expect(lens.pose).not.toBeNull(); got.add(lens.pose!.own ? 'own eyes' : lens.view); }
    phys.world.free(); return got;
  };
  expect([...await runs(3, 1.9, 402 / 874)].sort()).toEqual(['hero', 'who']); expect([...await runs(0.55, 0.75, 402 / 874)]).toEqual(['own eyes']);
}, 60_000);

it('goes after him within half a second when he is pushed away in the middle of a talk', async () => {
  // (just after a cut, when an ordinary one would have to wait longest)
  const phys = await place(), p = GIVERS['at the wall on the lower steps'].p, bad: string[] = [];
  for (const [size, aspect] of SIZES) for (const speaks of ['who', 'hero'] as const) {
    const lens = new TalkLens(phys);
    for (let t = 0; t < 4; t += DT) {
      const h = t < 1.5 ? at(-2.6, 26.3) : at(-1.2, 27.6), talk: Talk = { id: 1, who: { feet: p, eyes: eyes(p, h, 1.55) }, hero: { feet: h, eyes: eyes(h, p, 1.5) }, speaks, choices: false, brief: false, others: [] }, cam: Seen = { eye: { x: h.x, y: h.y + 1.6, z: h.z + 2 }, look: { yaw: 0, pitch: 0 }, yaw: 0, fov: 52, roll: 0 };
      lens.update(DT, talk, cam, aspect); if (t < 2) continue;
      const f = lens.view === 'hero' ? talk.hero.eyes : talk.who.eyes, on = spot(lens.pose!, f, aspect); if (Math.abs(on.x) > 0.9 || Math.abs(on.y) > 0.95) { bad.push(`${size} ${speaks} ${t.toFixed(1)} s: a face at ${on.x.toFixed(1)}, ${on.y.toFixed(1)}`); break; }
    }
  }
  phys.world.free(); expect(bad).toEqual([]);
});
