// Floors and walls that hurt (K5): each warns by sight and by sound before it can hurt anybody, each hurts whoever is there,
// and each can be got past.
import { describe, expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { foesOf, Glass, Hazards, heroOf, Plate, Row, Steam, Wheel, WARNS, type Body, type Cue, type Hazard, type Struck } from '../../src/kit/hazards';
import { M } from '../../src/metrics';
import { ring } from '../combat/ring';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), DT = M.tick;
const man = (pos: Vec, o: Partial<Body> = {}): Body & { took: (Struck & { t: number })[]; now: number } => { const b = { id: 'm', pos, grounded: true, tall: 1.75, took: [] as (Struck & { t: number })[], now: 0, struck(s: Struck) { b.took.push({ ...s, t: b.now }); return true; }, ...o }; return b; };
const beat = { on: 1.5, off: 2, first: 0.5 };
const ONE: Record<string, () => { h: Hazard; there: Vec; begin?: (h: never) => void }> = {
  row: () => ({ h: new Row({ at: V(0, 0, 0), hx: 2, hz: 0.6, beat }), there: V(0, 0, 0.2) }),
  steam: () => ({ h: new Steam({ from: V(-2, 1.1, 0), dir: V(1, 0, 0), len: 4, beat }), there: V(0, 0, 0) }),
  plate: () => ({ h: new Plate({ at: V(0, 0, 0), hx: 0.9, hz: 0.9 }), there: V(0.3, 0, 0.2), begin: (h: never) => (h as Plate).light() }),
  wheel: () => ({ h: new Wheel({ at: V(0, 0, 0), yaw: 0, up: 9, aside: 0, r: 9, arms: 8, every: 3.2, from: 0.3 }), there: V(0, 0, 0) }),
  glass: () => ({ h: new Glass({ a: V(-3, 1, -2), b: V(3, 1.6, -2), by: V(0, 0, 4), every: 5, first: 0.5 }), there: V(0, 0, 0) }),
};
/** runs it with one man in it; says when each cue came, and what the light showed */
function watch(h: Hazard, bodies: Body[], secs: number, each?: (t: number) => void): { cues: (Cue & { t: number })[]; light: number[] } {
  const all = new Hazards([h]), cues: (Cue & { t: number })[] = [], light: number[] = [];
  let t = 0;
  all.onCue((c) => cues.push({ ...c, t }));
  for (; t < secs; t += DT) { for (const b of bodies) (b as { now?: number }).now = t; each?.(t); all.tick(DT, bodies); light.push(h.lit); }
  return { cues, light };
}

/** was every `on` warned of, in time, by sound and by light? */
const fair = (w: ReturnType<typeof watch>, secs: number): boolean => w.cues.filter((c) => c.what === 'on').every((on) => {
  const warn = w.cues.filter((c) => c.what === 'warn' && c.t < on.t).at(-1);
  // (its light is on from the first moment of the warning)
  return !!warn && on.t - warn.t > secs - 0.03 && w.light.slice(Math.round(warn.t / DT) + 3, Math.round(on.t / DT)).every((l) => l > 0);
});

it('the check itself: a pipe that blows with no word, one with no light and one with no sound are all found out', () => {
  class Mute extends Steam { override tick(dt: number, b: readonly Body[], say: (w: Cue['what'], at?: Vec) => void): void { super.tick(dt, b, (w, at) => { if (w !== 'warn') say(w, at); }); } }
  class Dark extends Steam { override get lit(): number { return 0; } }
  class Sudden extends Steam { override tick(dt: number, b: readonly Body[], say: (w: Cue['what'], at?: Vec) => void): void { super.tick(dt, b, say); if (this.state === 'warn') this.t += dt * 4; } }
  const o = { from: V(-2, 1.1, 0), dir: V(1, 0, 0), len: 4, beat };
  expect([Steam, Mute, Dark, Sudden].map((K) => fair(watch(new K(o), [], 6), WARNS.steam))).toEqual([true, false, false, false]);
});

describe('each of the five', () => {
  it.each(Object.keys(ONE))('%s: a sound and a light come first, for as long as it says, and nobody is hurt before that', (id) => {
    const { h, there, begin } = ONE[id](), m = man(there); begin?.(h as never);
    const w = watch(h, [m], 12), ons = w.cues.filter((c) => c.what === 'on');
    expect(ons.length).toBeGreaterThan(0); expect(m.took.length).toBeGreaterThan(0); expect(fair(w, WARNS[h.what])).toBe(true);
    expect(m.took[0].t).toBeGreaterThan(ons[0].t - 1e-6); expect(m.took.every((s) => s.what === h.what)).toBe(true);
  });

  it.each(Object.keys(ONE))('%s: he who walks off at the first sign is not touched, and who stands by it never is', (id) => {
    const { h, there, begin } = ONE[id](), quick = man({ ...there }), aside = man(V(there.x, 0, there.z + (id === 'glass' ? 6 : 3))); begin?.(h as never);
    // 0.35 s to see it, then away at a walk
    let seen = -1;
    watch(h, [quick, aside], 3.9, (t) => { if (seen < 0 && h.state === 'warn') seen = t; if (seen >= 0 && t > seen + 0.35) quick.pos.z = Math.min(there.z + (id === 'glass' ? 6 : 3), quick.pos.z + 6.3 * DT); });
    expect(seen).toBeGreaterThanOrEqual(0); expect(quick.took).toEqual([]); expect(aside.took).toEqual([]);
  });
});

describe('what each does', () => {
  it('a live row throws him off it by the nearer line; his boots pay for one mistake, and the next is the last', () => {
    const h = new Row({ at: V(0, 0, 0), hx: 3, hz: 0.6 }), m = man(V(0, 0, 0.4), { boots: 1 });
    h.wake(); watch(h, [m], 1.2, () => { if (m.took.length) m.pos.z = 5; });
    expect(m.took).toHaveLength(1); expect(m.took[0]).toMatchObject({ share: 1 / 3, dz: 1, how: 'down' }); expect(m.boots).toBe(0);
    m.pos.z = -0.2; watch(h, [m], 0.05); expect(m.took[1]).toMatchObject({ share: 1, dz: -1 });
    h.kill(); watch(h, [m], 0.05); expect(h.state).toBe('off');
  });
  it('he can jump a live row, and a rope of glass at the knee', () => {
    const row = new Row({ at: V(0, 0, 0), hx: 3, hz: 0.6 }), up = man(V(0, 0.4, 0), { grounded: false });
    row.wake(); watch(row, [up], 1.5); expect(up.took).toEqual([]);
    const g = new Glass({ a: V(-3, 0.5, -2), b: V(3, 0.7, -2), by: V(0, 0, 4), every: 5, first: 0 }), over = man(V(0, 0.9, 0), { grounded: false }), under = man(V(1, 0, 0), { tall: 0.5 });
    watch(g, [over, under], 4); expect(over.took).toEqual([]); expect(under.took).toEqual([]);
  });
  it('a plate goes black, red, orange in three seconds; two seconds on it and he burns, and stepping off in time costs nothing', () => {
    const p = new Plate({ at: V(0, 0, 0), hx: 0.9, hz: 0.9 }), stays = man(V(0, 0, 0)), steps = man(V(0.4, 0, 0), { id: 'n' }), clogs = man(V(0, 0, 0.4), { id: 'lo', spared: ['plate'] });
    p.light(); let smoked = false;
    const { cues } = watch(p, [stays, steps, clogs], 6.5, (t) => { if (t > 4.8) steps.pos.x = 3; smoked ||= p.soles('m') > 0.6; });
    expect(cues.find((c) => c.what === 'on')!.t).toBeCloseTo(3, 1); expect(stays.took[0].t).toBeCloseTo(5, 1); expect(stays.took.length).toBe(2);
    expect(cues.find((c) => c.what === 'smoke')!.t).toBeLessThan(4.4); expect(smoked).toBe(true); expect(steps.took).toEqual([]); expect(clogs.took).toEqual([]);
    p.cool(); watch(p, [], 3); expect(p.heat).toBe(0);
  });
  it('an arm of the wheel throws him out of the gap on the side he came in by', () => {
    for (const z of [0.2, -0.2]) { const { h } = ONE.wheel(), m = man(V(0, 0, z)); watch(h, [m], 6); expect(m.took[0]).toMatchObject({ dz: Math.sign(z), how: 'down' }); }
  });
  it('the glass swings one way and then the other, once each, and takes little', () => {
    const { h } = ONE.glass(), m = man(V(0, 0, 0)); watch(h, [m], 11);
    expect(m.took.map((s) => s.dz)).toEqual([1, -1]); expect(m.took[0]).toMatchObject({ share: 0.05, how: 'stagger' });
  });
  it('the pipe knocks three times before it blows', () => {
    const { h } = ONE.steam(), { cues } = watch(h, [], 2);
    expect(cues.map((c) => c.what)).toEqual(['warn', 'knock', 'knock', 'knock', 'on']);
  });
});

describe('in a fight', () => {
  it('the steam takes both of them, and puts them where he led them (M19)', async () => {
    const r = await ring({ level: 6 }), p = r.hero.pos, f = r.fight.spawn('cleaver_boy', 6, { x: p.x, y: p.y, z: p.z - 2 });
    f.wake = () => {};
    const s = new Steam({ from: V(p.x - 2, p.y + 1.1, p.z - 2), dir: V(1, 0, 0), len: 4 }), all = new Hazards([s]), hp = f.hp;
    s.wake(1); r.run(2.2, () => { all.tick(M.tick, [heroOf(r.fight), ...foesOf(r.fight)]); return false; });
    expect(f.hp).toBeLessThan(hp); expect(f.pos.x).toBeGreaterThan(p.x + 0.3); expect(r.of('scathed')).toHaveLength(0);
  });
  it('and him, by the same three reactions', async () => {
    const r = await ring({ level: 6 }), p = r.hero.pos, row = new Row({ at: { ...p }, hx: 3, hz: 0.7 }), all = new Hazards([row]), me = heroOf(r.fight, 1);
    row.wake(); r.run(1.6, () => { all.tick(M.tick, [me]); return false; });
    expect(r.of('scathed')).toHaveLength(1); expect(r.of('scathed')[0]).toMatchObject({ what: 'row', how: 'down' });
    expect(row.touches(me)).toBeNull(); // thrown clear of it
    expect(r.fighter.hp / r.fighter.maxHp).toBeCloseTo(2 / 3, 1);
  });
});
