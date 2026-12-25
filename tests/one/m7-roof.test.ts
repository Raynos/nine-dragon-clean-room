// Mission 7, the roof of the lift: 8 by 6 m, open on all sides, the winch in the middle, and four waves on the way up.
import { describe, expect, it } from 'vitest';
import { Mover } from '../../src/actors/mover';
import { CARELESS, ORDINARY, type Skill } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import type { Foe } from '../../src/foes/foe';
import { OWN_IDS, send } from '../../src/foes/kinds';
import type { HookMan } from '../../src/foes/kinds/hookman';
import type { Winchman } from '../../src/foes/kinds/winchman';
import { GridNav } from '../../src/foes/nav';
import { FOREMAN } from '../../src/one/m7/ride';
import { LEVEL, MOST, Roof, SOON, WALK, waves, type Side, type Wave } from '../../src/one/m7/roof-fight';
import { box } from '../bot';
import { Ring } from '../combat/ring';

const BARE = { anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 50, z: 0 } }, Y = 50, FROM: Record<Side, Vec> = { left: { x: 0, y: Y, z: -2.4 }, right: { x: 0, y: Y, z: 2.4 }, open: { x: -3.4, y: Y, z: 0 }, rails: { x: 3.4, y: Y, z: 0 }, 'walk-left': { x: 0, y: Y, z: -3 - WALK.off }, 'walk-right': { x: 0, y: Y, z: 3 + WALK.off } };
async function roof(seed: number): Promise<Ring> {
  const phys = await Physics.create(), all = [box(0, Y - 0.2, 0, 4, 0.2, 3), box(0, Y + 0.45, 0, 0.55, 0.45, 0.4), ...[-1, 1].map((s) => box(0, Y - 0.2, s * (3 + WALK.off), WALK.long / 2, 0.2, WALK.wide / 2))], place = new Place(phys, { ...BARE, solids: all.map((b) => ({ ...b, tone: 'wall' as const })) });
  const r = new Ring(new Fight({ level: LEVEL, seed, place, hero: new Mover(place, { x: 2.4, y: Y, z: 1 }), nav: new GridNav(phys, { min: { x: -4, y: Y - 2, z: -7 }, max: { x: 4, y: Y + 5, z: 7 } }) })); r.run(0.1); return r;
}
const drone = (f: Foe): boolean => f.kind.id === ('watcher' as string);
/** the whole of one bridge; Tao is brought back up by his line when he goes over, as the mission does it */
async function bridge(n: Wave['bridge'], skill: Skill, seed: number, marked = false) {
  const r = await roof(seed), { fight } = r, plan = new Roof(), t0 = fight.time, up: Foe[] = []; plan.at(n); plan.marked = marked; let over = 0, gone = 0, most = 0, boss: Winchman | null = null;
  r.play(skill, seed, { ranged: false, hook: n === 2, heavy: true });
  const done = r.run(150, () => {
    for (const f of up) if (f.alive && f.pos.y < Y - 6) { gone++; f.overboard(); }
    if (r.hero.pos.y < Y - 4) { over++; r.fighter.hp -= r.fighter.maxHp * 0.08; r.hero.teleport({ x: 2.4, y: Y, z: 1 }); }
    const live = up.filter((f) => f.alive && !f.yielded), men = live.filter((f) => !drone(f)).length; most = Math.max(most, men);
    if (fight.markedBy) plan.marked = true;
    for (const c of plan.tick(1 / 60, { men, drones: live.length - men, braked: !!boss?.braked })) { const f = c.kind === 'winchman' ? fight.spawn('cleaver_boy', LEVEL, { ...FROM[c.from] }, { own: FOREMAN }) : send(fight, c.kind, LEVEL, { ...FROM[c.from] }); f.wake(); up.push(f); if (c.from.startsWith('walk-')) (f.mind as HookMan).across = true; if (c.kind === 'winchman') { boss = f.mind as Winchman; boss.brake = { x: 3.4, y: Y, z: 0 }; } }
    return r.fighter.hp <= 0 || r.fighter.down || (plan.out && up.length > 0 && up.every((f) => !f.alive || f.yielded || (drone(f) && up.length > 1)));
  });
  return { won: done && !r.fighter.down && r.fighter.hp > 0, t: fight.time - t0, hp: r.fighter.hp / r.fighter.maxHp, over, gone, most, braked: !!(boss as Winchman | null)?.braked, came: up.length, marked: plan.marked };
}

describe('the roof of the lift', () => {
  it('sends only kinds that exist, four bridges in order, the winchman last', () => {
    expect(waves.map((w) => w.bridge)).toEqual([1, 2, 3, 4]); for (const c of waves.flatMap((w) => w.men)) expect(OWN_IDS).toContain(c.kind); expect(waves[3].men[0].kind).toBe('winchman');
  });
  it('never more than four men and one drone; four guards only for whoever is marked, two more only for the brake', () => {
    for (const marked of [false, true]) { const p = new Roof(); p.at(3); p.marked = marked; let n = 0; for (let i = 0; i < 1200; i++) n += p.tick(1 / 60, { men: n, drones: 0, braked: false }).length; expect(n).toBe(marked ? 4 : 2); expect(p.out).toBe(true); }
    const full = new Roof(); full.at(1); for (let i = 0; i < 1200; i++) expect(full.tick(1 / 60, { men: MOST.men, drones: 0, braked: false })).toEqual([]); expect(full.out).toBe(false); expect(full.tick(1 / 60, { men: 2, drones: 0, braked: false })).toHaveLength(2);
    const last = new Roof(); last.at(4); let n = 0; for (let i = 0; i < 600; i++) n += last.tick(1 / 60, { men: n, drones: 0, braked: i > 300 }).length; expect(n).toBe(3);
  });
  it('with nobody left up there the next one comes soon, and not by the clock', () => {
    const waits = (n: Wave['bridge'], left: number): number => { const p = new Roof(); p.at(n); let sent = 0, empty = 0, most = 0; for (let i = 0; i < 2400 && !p.out; i++) { const on = i % 60 < left ? 1 : 0, is = p.tick(1 / 60, { men: on, drones: 0, braked: false }).length; sent += is; empty = on || is ? 0 : empty + 1; most = Math.max(most, empty / 60); } expect(sent).toBeGreaterThan(0); return most; };
    for (const n of [1, 2, 3, 4] as const) expect(waits(n, 0), `bridge ${n}`).toBeLessThanOrEqual(SOON + 0.05);
    /* (and as long as somebody is up there it goes by the clock as before) */ const p = new Roof(); p.at(2); let t = 0; const at: number[] = []; for (; t < 14; t += 1 / 60) for (const _ of p.tick(1 / 60, { men: 0, drones: 1, braked: false })) at.push(t); expect(at.at(-1)).toBeGreaterThan(11.9);
  });
  it('a hook man on his walkway: step aside, and the winch pulls him over the gap and onto the roof', async () => {
    const r = await roof(3), f = send(r.fight, 'hookman', LEVEL, { ...FROM['walk-left'] }), m = f.mind as HookMan; m.across = true; f.wake();
    r.hero.teleport({ x: 1.5, y: Y, z: 1.5 }); expect(r.run(6, () => f.act?.a.id === 'hook' && f.act.tell.locked)).toBe(true); r.hand.move.x = 1; r.hand.tap('dodge'); r.run(0.3); r.hand.move.x = 0;
    expect(r.run(3, () => f.soft > 1)).toBe(true); r.run(0.6); expect(f.pos.z).toBeGreaterThan(-3.2); expect(f.pos.y).toBeGreaterThan(Y - 0.3); expect(r.of('hurt')).toEqual([]);
  });
  it('and with his line cut for the second time he goes over backwards, off his walkway', async () => {
    const r = await roof(3), f = send(r.fight, 'hookman', LEVEL, { ...FROM['walk-right'] }); (f.mind as HookMan).across = true; f.wake(); r.hero.teleport({ x: 1.5, y: Y, z: -1 });
    expect(r.run(6, () => f.act?.a.id === 'hook' && f.act.tell.locked)).toBe(true); r.hand.tap('attack'); expect(r.run(2.5, () => f.pos.y < Y - 1)).toBe(false); expect(r.of('sever')).toHaveLength(1);
    expect(r.run(8, () => f.act?.a.id === 'hook' && f.act.tell.locked)).toBe(true); r.hand.tap('attack'); expect(r.run(2.5, () => f.pos.y < Y - 3)).toBe(true); expect(r.of('sever')).toHaveLength(2);
    f.overboard(); expect(r.of('kill').at(-1)?.credited).toBe(true);
  });
  it('can be held by an ordinary player, bridge by bridge', { timeout: 100_000 }, async () => {
    const short: string[] = []; for (const w of waves) for (const [who, skill] of [['ordinary', ORDINARY], ['careless', CARELESS]] as [string, Skill][]) {
      const all: Awaited<ReturnType<typeof bridge>>[] = []; for (let s = 1; s <= (w.bridge === 4 && who === 'ordinary' ? 5 : 3); s++) all.push(await bridge(w.bridge, skill, s, w.bridge === 3 && s === 3));
      if (process.env.SAY) process.stdout.write(`ROOF ${w.bridge} ${who}: ${all.map((x) => `${x.won ? 'won' : 'lost'} ${x.t.toFixed(0)}s hp ${(x.hp * 100).toFixed(0)} men ${x.came} over ${x.over} gone ${x.gone}${x.braked ? ' BRAKED' : ''}${x.marked ? ' marked' : ''}`).join(' | ')}\n`);
      for (const x of all) expect(x.most).toBeLessThanOrEqual(MOST.men); if (who === 'ordinary' && (all.filter((x) => x.won).length < (w.bridge === 4 ? 4 : 2) || (w.bridge === 4 && all.some((x) => x.won && (x.t < 45 || x.t > 100))) || (w.bridge < 3 && all.some((x) => x.t > 45)))) short.push(`bridge ${w.bridge}`);
    }
    expect(short).toEqual([]);
  });
});
