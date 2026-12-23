// The sledge of mission 9, by somebody who heeds the word and by somebody who does nothing. And its last street: Lady Sung's collectors on their real ground, fought by an ordinary bot and a careless one, and the winding gate, by a quick hand and a slow one.
import { describe, expect, it } from 'vitest';
import type { Drift } from '../../pages/one/types';
import { Bot, CARELESS, Hand, ORDINARY, type Skill } from '../../src/combat/bot';
import { expectedTier } from '../../src/combat/balance';
import { open, type Bout } from '../../src/kit/bout';
import { M } from '../../src/metrics';
import { Collectors, COMERS, MOST } from '../../src/one/m9/collectors';
import { AT, fence, GATE, type GateEvent, holdsHim, steelAt, WindingGate } from '../../src/one/m9/gate';
import { type Does, SledgeRun } from '../../src/one/m9/ride';
import { STREET, street } from '../../src/one/m9/street';

const parts = await street({ gone: 0, speed: 0, to: 0 } as Drift);
const ground = { id: 'collectors', level: 9, yard: () => ({ solids: [...parts.ground.solids, /* (the gate is down) */ { x: 0, y: 1.2, z: 0, hx: STREET.open, hy: 1.2, hz: 0.06 }], spawn: { x: 0.6, y: 0, z: 8 }, facing: Math.PI }) } as unknown as Bout;
async function fought(seed: number, skill: Skill, tries = 0) {
  const s = await open(ground, seed), all = new Collectors(s.fight, { level: 9, tries }), bot = new Bot(s.fight, skill, seed); s.fight.fighter.grow(9, expectedTier(9)); all.wake(); let t = 0, is: 'on' | 'won' | 'lost' = 'on', most = 0, low = 0;
  for (; t < 180 && is === 'on'; t += M.tick) { bot.think(); s.fight.tick(bot.hand, bot.look); is = all.tick(M.tick); most = Math.max(most, all.up); for (const f of all.foes) if (f.alive) low = Math.min(low, f.pos.y); }
  return { is, t: Math.round(t), most, low, came: all.foes.length, hp: Math.round((100 * Math.max(0, s.fight.fighter.hp)) / s.fight.fighter.maxHp) };
}
describe('the collectors', () => {
  it('fall to an ordinary hand in four tries of five, and to a careless one now and then', async () => {
    const ordinary = [], careless = []; for (let s = 1; s <= 5; s++) ordinary.push(await fought(s, ORDINARY)); for (let s = 1; s <= 4; s++) careless.push(await fought(s, CARELESS));
    console.log(`COLLECTORS ordinary\n${ordinary.map((x) => JSON.stringify(x)).join('\n')}\ncareless\n${careless.map((x) => JSON.stringify(x)).join('\n')}`);
    for (const x of [...ordinary, ...careless]) { expect(x.most).toBeLessThanOrEqual(MOST); expect(x.low).toBeGreaterThan(-0.6); if (x.is === 'won') expect(x.came).toBe(COMERS.length); }
    expect(ordinary.filter((x) => x.is === 'won').length).toBeGreaterThanOrEqual(4); expect(careless.filter((x) => x.is === 'won').length).toBeGreaterThanOrEqual(1);
  }, 200_000);
});

/** walks at 4.5 m/s, `slow` times as slowly, and waits so long before every new thing (s) */
function winds(slow: number, waits: number, stands = 0) {
  const said: { e: GateEvent; t: number }[] = [], g = new WindingGate((e) => said.push({ e, t: g.t })), p = { x: 0.6, y: 0, z: 9 }, dt = 1 / 60; let idle = waits, last = ''; for (let t = 0; t < stands; t += dt) g.tick(dt, p, false);
  const y = (z: number): number => (z > STREET.top ? 0 : Math.max(STREET.foot.y, ((STREET.top - z) / (STREET.top - STREET.foot.z)) * STREET.foot.y));
  for (let i = 0; i < 60 * 240 && !g.over; i++) {
    const to = g.bag === 'jammed' ? AT.bag : g.boy === 'missed' && g.lets ? AT.boy : g.boy === 'follows' ? { x: 0, z: 1.4 } : g.steel <= 0 && g.lets ? { x: 0, z: STREET.steel + 1 } : STREET.post, what = `${g.bag}${g.boy}${g.steel <= 0}`;
    if (what !== last) { last = what; idle = waits; } if ((idle -= dt) > 0) { g.tick(dt, p, false); continue; }
    const dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz), v = (4.5 / slow) * dt; if (d > 0.5) { p.x += (dx / d) * v; p.z += (dz / d) * v; p.y = y(p.z); } if (g.can(p) !== 'wind') g.press(p); g.tick(dt, p, g.can(p) === 'wind');
  }
  return { g, said };
}
describe('the winding gate', () => {
  it('lets all nine out for a quick hand, and four for a slow one', () => {
    const quick = winds(1, 0.4), slow = winds(1.6, 9); console.log('GATE quick', quick.g.out, Math.round(quick.g.t), JSON.stringify(quick.said.filter((x) => x.e !== 'click').map((x) => [x.e, Math.round(x.t)])), '\nslow', slow.g.out, Math.round(slow.g.t), JSON.stringify(slow.said.filter((x) => x.e !== 'click').map((x) => [x.e, Math.round(x.t)])));
    expect(quick.g.over).toBe(true); expect(quick.g.out).toBe(GATE.people); expect(slow.g.over).toBe(true); expect(slow.g.out).toBeGreaterThanOrEqual(GATE.sure); expect(slow.g.out).toBeLessThan(GATE.people); expect(slow.g.out + slow.g.back).toBe(GATE.people);
  });
  it('is a race: who stands still loses people from the first quarter of a minute on, and before the steel is down only four are out', () => {
    const outs = [0, 5, 14, 18, 25, 45].map((s) => winds(1, 0.4, s).g.out); console.log('GATE stands still', JSON.stringify(outs)); expect(outs.slice(0, 2)).toEqual([9, 9]); expect(outs[2]).toBeLessThan(9); expect(outs[3]).toBeLessThan(outs[2]!); expect(outs.slice(4)).toEqual([4, 4]);
  });
  it('drops its steel faster once it is at head height, and never lets it up', () => {
    let was = steelAt(0); for (let t = 0.1; t < 60; t += 0.1) { const now = steelAt(t); expect(now).toBeLessThanOrEqual(was); was = now; } expect(steelAt(GATE.slow)).toBeCloseTo(GATE.shout, 5); expect(steelAt(GATE.slow + GATE.fast)).toBe(0); expect(steelAt(GATE.slow - 5) - steelAt(GATE.slow)).toBeLessThan(steelAt(GATE.slow) - steelAt(GATE.slow + 5));
  });
  it('has her tables stop who walks, from both sides, and not who jumps or goes round their end', () => {
    const { z, to, thick } = STREET.tables; expect(fence({ x: 0, y: 0, z: z + 0.1 }, z + 1)).toBe(z + thick); expect(fence({ x: 0, y: 0, z: z + 0.1 }, z - 1)).toBe(z - thick); expect(fence({ x: 0, y: 0.8, z }, z + 1)).toBeNull(); expect(fence({ x: to + 0.4, y: 0, z }, z + 1)).toBeNull(); expect(to + 0.4 + 0.35).toBeLessThan(STREET.half);
  });
  it('closes its steel at the same time whatever he does', () => { const shut = (x: ReturnType<typeof winds>): number => x.said.find((s) => s.e === 'shut')!.t; expect(Math.abs(shut(winds(1, 0.4)) - shut(winds(1.6, 9)))).toBeLessThan(0.05); });
  it('does not keep him waiting once nobody is behind it any more', () => { const g = new WindingGate(), at = { x: 0, y: 0, z: 3 }; g.t = 20; g.high = GATE.top; g.bag = 'cut'; g.boy = 'out'; g.out = GATE.people; let t = 0; for (; g.steel > 0 && t < 60; t += 1 / 60) g.tick(1 / 60, at, false); expect(g.can(STREET.post)).toBeNull(); expect(t).toBeGreaterThan(8); expect(t).toBeLessThan(14); });
  it('jams once and misses the boy once, and nobody comes under it before it is at the knee', () => {
    const { g, said } = winds(1, 0.4), n = (e: GateEvent): number => said.filter((s) => s.e === e).length; expect(n('jams')).toBe(1); expect(n('missed')).toBe(1); expect(n('boy')).toBe(1); expect(n('out')).toBe(g.out);
    expect(said.find((s) => s.e === 'out')!.t).toBeGreaterThan((GATE.knee / GATE.lift) * GATE.turn);
  });
});

/** `late`: s after the word that he does it */
function rides(heeds: boolean, late = 0.35) {
  const met: string[] = [], run = new SledgeRun((what, clean) => met.push(clean ? what : `${what}! at ${run.s.toFixed(0)} m, ${run.v.toFixed(1)} m/s`)); run.go(); let word: string | null = null, since = 0, done = false; const dt = 1 / 60;
  while (!run.over && run.t < 300) { const is = run.says; if (is !== word) { word = is; since = 0; done = false; } since += dt; const now = heeds && is !== null && since > late, does: Does = { brake: now && is === 'bend', duck: now && is === 'root' && !done && run.next!.t < 0.6, jump: now && is === 'gap' && !done && run.next!.t < 0.45 }; if (does.duck || does.jump) done = true; run.tick(dt, does); }
  return { run, met };
}
describe('the coffin sledge', () => {
  it('goes down without a scratch for whoever does what the word says, in about 45 seconds', () => {
    const { run, met } = rides(true); console.log('SLEDGE heeds', Math.round(run.t), 's, hits', run.hits, 'clean', run.clean, '\n', met.join(' ')); expect(run.over).toBe(true); expect(run.hits).toBeLessThanOrEqual(1); expect(run.t).toBeGreaterThan(35); expect(run.t).toBeLessThan(65);
    for (const w of ['root', 'gap', 'bend']) expect(met).toContain(w);
  });
  it('knocks whoever does nothing about, and still brings him down', () => { const { run } = rides(false); console.log('SLEDGE nothing', Math.round(run.t), 's, hits', run.hits); expect(run.over).toBe(true); expect(run.hits).toBeGreaterThan(8); });
});

/** he himself, with the real ground under him: `to` is where he walks */
async function walked(from: { x: number; z: number }) {
  const s = await open({ id: 'gate', level: 9, yard: () => ({ solids: parts.ground.solids, spawn: { x: from.x, y: 0, z: from.z }, facing: Math.PI }) } as unknown as Bout, 1), rules = new WindingGate(), hand = new Hand(), look = { yaw: 0, pitch: 0 }; let side = from.z;
  const go = (to: { x: number; z: number } | null, secs: number, winds = false): void => { for (let t = 0; t < secs; t += M.tick) { const p = s.hero.pos, far = to ? Math.hypot(to.x - p.x, to.z - p.z) : 0; hand.move.y = far > 0.2 ? 1 : 0; if (to && far > 0.2) look.yaw = Math.atan2(p.x - to.x, p.z - to.z); hand.now += M.tick; s.fight.tick(hand, look); const w = winds && rules.can(p) === 'wind'; rules.tick(M.tick, p, w); side = holdsHim(s.hero, rules, w, side, M.tick); } };
  return { rules, go, at: s.hero.pos };
}
describe('he himself at the gate', () => {
  it('winds it, and then walks down the stair to the steel and up again: walls stop him where they are, and nowhere else', async () => {
    const { rules, go, at } = await walked({ x: 0, z: 11 });
    // (into the table, which stops him, and round its end)
    go({ x: 0, z: 4 }, 2); expect(at.z).toBeGreaterThan(STREET.tables.z); go({ x: 3.55, z: 9.4 }, 3); go({ x: 3.55, z: 7 }, 2); expect(at.z).toBeLessThan(STREET.tables.z - STREET.tables.thick);
    // (into the bars, and then to the handle)
    go({ x: 0, z: 1.2 }, 3); go({ x: 0, z: -3 }, 2); expect(at.z).toBeGreaterThan(STREET.gate + 0.4); go({ x: 1.75, z: 1 }, 2); go(null, 7, true); expect(rules.bag).toBe('jammed'); go({ x: 0, z: 1.1 }, 1); rules.press(at); expect(rules.bag).toBe('cut');
    go({ x: 1.75, z: 1 }, 2); go(null, 12, true); expect(rules.lets).toBe(true); go({ x: 0, z: 1.1 }, 1.5); go({ x: 0, z: -14.4 }, 6); expect(at.y).toBeLessThan(STREET.foot.y + 0.1); expect(at.z).toBeLessThan(-14);
    // (the steel, when it is down)
    go(null, 40); expect(rules.steel).toBe(0); expect(rules.can(at)).toBe('hand'); go({ x: 0, z: -20 }, 2); expect(at.z).toBeGreaterThan(STREET.steel + 0.5); go({ x: 0, z: 1.4 }, 5); expect(at.y).toBeGreaterThan(-0.1); expect(at.z).toBeGreaterThan(1);
  }, 60_000);
  it('has a mark for whatever he is wanted at next', () => {
    const g = new WindingGate(); expect(g.mark).toBe(STREET.post); g.bag = 'jammed'; expect(g.mark).toBe(AT.bag); g.bag = 'cut'; g.boy = 'missed'; expect(g.mark).toBe(STREET.post); g.high = GATE.top; expect(g.mark).toBe(AT.boy); g.boy = 'follows'; expect(g.mark!.y).toBe(0); g.boy = 'out'; expect(g.mark).toBeNull(); g.out = GATE.people; g.steel = 0; expect(g.mark).toBeNull(); g.down = GATE.told + 1; expect(g.mark!.z).toBe(STREET.steel);
  });
});
