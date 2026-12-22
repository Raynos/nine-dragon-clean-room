// He runs through both streets, up and down and at any hour, and nobody holds him up: people see him and step aside.
import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/core/rng';
import { gorgeCrowd, stepping, type GorgePeople } from '../../src/crowd/gorge';
import { fixed } from '../../src/crowd/room';
import { sunnyCrowd } from '../../src/crowd/sunny';
import type { Live } from '../../src/crowd/view';

const DT = 1 / 60, PACE = 7, /** half of him and half of them (m) */ BODY = 0.3 + 0.24;
interface Street { people: readonly Live[]; step: GorgePeople['step'] }
const night = (): Street => { const c = gorgeCrowd(new Rng('gorge')); return { people: c.people, step: stepping(c.people, c.walkers, 5) }; };
const sunny = (): Street => { const c = sunnyCrowd(new Rng('sunny')); return { people: c.people, step: stepping(c.people, c.walkers, 1.4) }; };

/** he only pushes forward along `x`, and slides round whoever he touches; how long it takes him, against a street with nobody in it */
function run({ people, step }: Street, x: number, from: number, to: number, start: number): { slower: number; pressed: number; who: string } {
  const way = Math.sign(to - from), him = { x, z: from, vx: 0, vz: way * PACE }; let t = 0, pressed = 0, who = '';
  for (let i = 0; i < start * 60; i++) step(DT, i * DT, null);
  while ((to - him.z) * way > 0 && t < 60) {
    step(DT, start + t, him); him.z += way * PACE * DT; him.x += Math.max(-2, Math.min(2, (x - him.x) * 4)) * DT;
    for (const a of people) { const dx = him.x - a.pos.x, dz = him.z - a.pos.z, d = Math.hypot(dx, dz); if (d < BODY) { if (BODY - d > pressed) { pressed = BODY - d; who = `${a.who.id} at ${a.pos.z.toFixed(1)}`; } const k = BODY / Math.max(d, 1e-3); him.x = a.pos.x + (d < 1e-3 ? BODY : dx * k); him.z = a.pos.z + dz * k; } }
    t += DT;
  }
  return { slower: t / (Math.abs(to - from) / PACE), pressed, who };
}

for (const [name, street, line, ends] of [['the dark street', night, 1.7, [-60, 5]], ['the sunny street', sunny, 0.8, [-36, 8]]] as const) describe(name, () => {
  it('lets him through at a run, up and down, whenever he comes', () => {
    for (const start of [0, 7, 19, 40]) for (const [from, to] of [ends, [ends[1], ends[0]]]) {
      const r = run(street(), line, from, to, start);
      expect(r.slower, `from ${from} after ${start} s, held by ${r.who}`).toBeLessThan(1.08);
    }
  });
  it('would hold him up if nobody stepped aside', () => {
    const s = street(), r = Math.max(...[0, 7, 19].map((start) => run({ people: s.people, step: (dt, t) => s.step(dt, t, null) }, line, ends[0], ends[1], start).slower));
    expect(r).toBeGreaterThan(1.02);
  });
  it('keeps strangers 0.6 m apart and those who belong together 0.4 m', () => {
    const s = street(), near = new Map<string, number>();
    for (let i = 0; i < 1500; i++) {
      s.step(0.1, i * 0.1, null);
      for (let a = 0; a < s.people.length; a++) for (let b = a + 1; b < s.people.length; b++) {
        const p = s.people[a], q = s.people[b]; if (p.idle && q.idle) continue;
        const d = Math.hypot(p.pos.x - q.pos.x, p.pos.z - q.pos.z), of = (n: Live): number => (n as { beside?: number }).beside ? 1 : 0, hand = (n: Live): boolean => !!(n as { always?: boolean }).always, least = hand(p) || hand(q) ? 0.3 : of(p) || of(q) ? 0.4 : 0.6;
        if (d < least) { const k = `${p.who.id} ${q.who.id} at ${p.pos.x.toFixed(1)}, ${p.pos.z.toFixed(1)}`.replace(/(\.\d)\d+/g, '$1'), pair = k.split(' at ')[0]; near.set(pair, Math.min(near.get(pair) ?? 9, d)); }
      }
    }
    expect([...near].map(([k, d]) => `${k}: ${d.toFixed(2)}`)).toEqual([]);
  });
  it('is as it was once he has gone', () => {
    const s = street(), still = s.people.filter((a) => a.who.role === 'watcher').map((a) => ({ a, x: a.pos.x, z: a.pos.z }));
    run(s, line, ends[0], ends[1], 0); for (let i = 0; i < 300; i++) s.step(DT, 20 + i * DT, null);
    for (const { a, x, z } of still) expect(Math.hypot(a.pos.x - x, a.pos.z - z)).toBeLessThan(0.01);
  });
  it('keeps those who sit or work where they are', () => {
    const s = street(), seats = s.people.filter(fixed).map((a) => ({ a, x: a.pos.x, z: a.pos.z }));
    run(s, line, ends[1], ends[0], 0); expect(seats.length).toBeGreaterThan(3);
    for (const { a, x, z } of seats) expect([a.pos.x, a.pos.z]).toEqual([x, z]);
  });
});
