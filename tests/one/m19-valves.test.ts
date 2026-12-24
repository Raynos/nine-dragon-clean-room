// The valve hall of mission 19 (src/one/m19/valves.ts): what she turns on, what each wheel takes from her, and that it can be won.
import { describe, expect, it } from 'vitest';
import { expectedTier } from '../../src/combat/balance';
import { Hand } from '../../src/combat/bot';
import { Rng } from '../../src/core/rng';
import { open, type Bout } from '../../src/kit/bout';
import { block } from '../../src/kit/grey';
import { M } from '../../src/metrics';
import { Doorway } from '../../src/one/m3/where';
import { HALL, VALVES, Valves, Works, type ValveEvent } from '../../src/one/m19/valves';

const { hx, z0, z1, high, steps, half, stand } = HALL;
const room = { id: 'valves', level: 19, yard: () => ({ solids: [block(-hx, hx, -1, 0, z0, z1, 'floor'), block(-hx - 0.4, -hx, 0, high, z0, z1), block(hx, hx + 0.4, 0, high, z0, z1), block(-hx, hx, 0, high, z0 - 0.4, z0), block(-hx, hx, 0, high, z1, z1 + 0.4), ...steps.map((s) => block(s.x - half.x, s.x + half.x, 0, stand, s.z - half.z, s.z + half.z))], spawn: { x: 0, y: 0, z: 0 }, facing: Math.PI }) } as unknown as Bout;
async function hall(pair: 0 | 1 | 2, seed = 1, open_?: number) {
  const s = await open(room, seed); s.fight.fighter.grow(19, expectedTier(19)); const hand = new Hand(), look = { yaw: 0, pitch: 0 }, told: { e: ValveEvent; t: number }[] = [], v = new Valves(s.fight, { pair, level: 19, open: open_ }); let t = 0; v.on((e) => told.push({ e, t }));
  const step = (secs = M.tick): void => { for (const end = t + secs - 1e-9; t < end; t += M.tick) { hand.now += M.tick; s.fight.tick(hand, look); v.tick(hand); } };
  return { ...s, v, hand, look, told, step, rng: new Rng(seed), get t() { return t; }, alone() { for (const f of v.men) s.fight.remove(f); }, go(x: number, z: number, near = 0.25): boolean { const p = s.hero.pos, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), c = Math.cos(look.yaw), n = Math.sin(look.yaw); hand.move.x = hand.move.y = 0; if (d < near) return true; hand.move.x = (c * dx - n * dz) / d; hand.move.y = (-n * dx - c * dz) / d; return false; } };
}
type Hall = Awaited<ReturnType<typeof hall>>;
const turned = (b: Hall): void => { const n = b.v.due!, at = b.v.at(n); b.hero.teleport({ ...at, y: at.y + 0.02 }); b.hand.release('interact'); b.step(0.1); b.hand.press('interact'); b.step(VALVES.hold + 0.1); b.hand.release('interact'); b.step(0.05); };

describe('the valve hall', () => {
  it('has a wheel open after 0.8 s with his hands on it, one after the other, and not from far off', async () => {
    const b = await hall(2, 1, 0); b.alone(); b.hero.teleport({ ...b.v.at(0), y: 0.02 }); b.step(0.1); b.hand.press('interact'); b.step(0.7); expect(b.v.open).toBe(0); b.step(0.15); expect(b.v.open).toBe(1);
    // (held on, the next one does not turn by itself, and from here it is out of reach)
    b.hero.teleport({ ...b.v.at(1), y: 0.02 }); b.step(1.2); expect(b.v.open).toBe(1); b.hand.release('interact'); b.step(0.05); b.hand.press('interact'); b.step(0.9); expect(b.v.open).toBe(2);
  }, 60_000);
  it('takes his hands off the wheel with a hit', async () => {
    const b = await hall(2, 1, 0); b.alone(); b.hero.teleport({ ...b.v.at(0), y: 0.02 }); b.step(0.1); b.hand.press('interact'); b.step(0.5); expect(b.v.turning).not.toBeNull();
    b.fight.emit({ type: 'hurt', tell: {} as never, amount: 1, hp: 1, how: 'flinch', dx: 0, dz: 1 }); b.step(0.6); expect(b.v.open).toBe(0); expect(b.told.some((x) => x.e.type === 'broken')).toBe(true); b.hand.release('interact'); b.step(0.05); b.hand.press('interact'); b.step(0.9); expect(b.v.open).toBe(1);
  }, 60_000);
  it('blows where he stands, after three knocks, and takes more from her people than from him', async () => {
    const b = await hall(0), cues: { what: string; t: number; x: number }[] = []; b.v.onCue((c) => cues.push({ what: c.what, t: b.t, x: c.at.x })); const [man] = b.v.men, hp = man!.hp, mine = b.fight.fighter.hp; let his = 0;
    while (b.t < 6 && !cues.some((c) => c.what === 'off')) { b.hero.teleport({ x: 4.2, y: 0.02, z: 3.9 }); b.fight.fighter.hp = mine; if (!his) Object.assign(man!.pos, { x: 4.2, y: 0.02, z: -2 }); b.step(); if (man!.hp < hp) his = hp - man!.hp; }
    const on = cues.find((c) => c.what === 'on')!; expect(cues.filter((c) => c.what === 'knock' && c.t < on.t)).toHaveLength(3); expect(on.t - cues.find((c) => c.what === 'warn')!.t).toBeGreaterThan(1); expect(on.x).toBeCloseTo(4.2); expect(his / man!.maxHp).toBeGreaterThan(0.25);
  }, 60_000);
  it('brings the water in to the shin, leaves the iron steps dry, and slows whoever stands in it; the lamp goes last', async () => {
    const b = await hall(1); b.step(2.5); expect([...b.v.tricks]).toEqual(['water']); expect(b.v.flood.depth({ x: 0, y: 0, z: 0 })).toBeCloseTo(VALVES.shin); expect(b.v.flood.depth({ x: steps[0].x, y: stand, z: steps[0].z })).toBe(0); expect(b.hero.wade).toBeLessThan(0.9);
    const c = await hall(2); expect(c.v.tricks.size).toBe(0); c.step(VALVES.lamp + 0.1); expect([...c.v.tricks]).toEqual(['dark']); c.alone(); turned(c); expect(c.v.tricks.size).toBe(0); expect(c.told.filter((x) => x.e.type === 'trick').map((x) => (x.e as { on: boolean }).on)).toEqual([true, false]); expect(c.v.state).toBe('won');
  }, 60_000);
  it('is the same hall wherever it lies in the city, and whatever way it is turned', async () => {
    const door = new Doorway({ x: 45, y: 21, z: -85 }, Math.PI / 2), put = (b: ReturnType<typeof block>) => ({ ...b, ...door.to(b.x, b.y, b.z), hx: b.hz, hz: b.hx }), s = await open({ id: 'turned', level: 19, yard: () => ({ solids: room.yard().solids.map(put), spawn: door.to(0, 0, 2), facing: 0 }) } as never, 1), hand = new Hand(), look = { yaw: 0, pitch: 0 };
    const v = new Valves(s.fight, { pair: 2, level: 19, open: 1, works: new Works(door) }), blew: number[] = [], step = (secs: number): void => { for (let i = Math.round(secs / M.tick); i > 0; i--) { hand.now += M.tick; s.fight.tick(hand, look); v.tick(hand); } }, stands = (x: number, z: number): void => { s.hero.teleport(door.to(x, 0.02, z)); };
    for (const f of v.men) { const q = door.from(f.pos); expect(Math.abs(q.x)).toBeCloseTo(1, 1); expect(q.z).toBeCloseTo(4.1, 1); } expect(v.flood.depth(door.to(0, 0, 0))).toBeCloseTo(0); for (const f of v.men) s.fight.remove(f); v.onCue((c) => { if (c.what === 'on') blew.push(door.from(c.at).x); });
    stands(4, 3); step(4); expect(blew).toHaveLength(1); expect(blew[0]).toBeCloseTo(4.2); expect(v.flood.depth(door.to(0, 0, 0))).toBeCloseTo(VALVES.shin); expect(v.flood.depth(door.to(steps[0].x, stand, steps[0].z))).toBe(0);
    const at = v.at(1); s.hero.teleport(door.to(at.x, 0.02, at.z)); step(0.1); expect(v.can).toBe(1); hand.press('interact'); step(VALVES.hold + 0.1); expect(v.open).toBe(2); expect([...v.tricks]).toEqual(['water', 'dark']);
    const { pos } = v.fong; s.hero.teleport(door.to(pos.x - 1.6, 0.02, pos.z), Math.PI); expect(v.atHer).toBe(true);
  }, 60_000);
  it('keeps on whatever he has left her: with no wheel turned, all three at once', async () => {
    const b = await hall(2, 1, 0); b.step(3); expect([...b.v.tricks].sort()).toEqual(['dark', 'steam', 'water']); expect(b.v.flood.depth({ x: 0, y: 0, z: 0 })).toBeCloseTo(VALVES.shin); b.alone(); const left: number[] = []; for (let i = 0; i < 5; i++) { expect(b.v.due).toBe(i); turned(b); left.push(b.v.tricks.size); } expect(left).toEqual([3, 2, 2, 1, 0]); expect(b.v.state).toBe('won');
  }, 60_000);
  it('does not let him swing at her, and lets him swing at everybody else', async () => {
    const b = await hall(0); b.step(0.5); const { pos } = b.v.fong, swings: string[] = []; b.fight.on((e) => { if (e.type === 'swing') swings.push(e.weapon); });
    b.hero.teleport({ x: pos.x - 1.6, y: 0.02, z: pos.z }, Math.PI / 2); expect(b.v.atHer).toBe(true); for (const a of ['attack', 'heavy'] as const) { b.hand.tap(a); b.step(0.1); } expect(swings).toHaveLength(0); expect(b.told.some((x) => x.e.type === 'pulled')).toBe(true);
    b.hero.teleport({ x: pos.x - 1.6, y: 0.02, z: pos.z }, -Math.PI / 2); expect(b.v.atHer).toBe(false); b.hand.tap('attack'); b.step(0.3); expect(swings.length).toBeGreaterThan(0);
  }, 60_000);
  it('has her keep away from him along her wall', async () => {
    const b = await hall(0); b.alone(); let near = Infinity; for (let i = 0; i < 40; i++) { const x = b.rng.range(-9, 9); for (let k = 0; k < 40; k++) { b.go(x, 0); b.step(0.05); near = Math.min(near, Math.hypot(b.hero.pos.x - b.v.fong.pos.x, b.hero.pos.z - b.v.fong.pos.z)); } } expect(Math.abs(b.v.fong.pos.x)).toBeLessThan(hx); console.log('FONG nearest', near.toFixed(1)); expect(near).toBeGreaterThan(1.5);
  }, 60_000);
  /** he turns to whoever is nearest, answers most of what he sees, and goes to the wheel when nobody is close. `reads`: how often he answers right; `late`: s until he does */
  it.each([['fair', 0.85, 0.16], ['new', 0.6, 0.26]] as const)('is won by somebody %s, pair for pair', async (_who, reads, late) => {
    const from = [0, 0, 0, 0], sum = [0, 0, 0, 0], good = [0, 0, 0, 0]; for (const pair of [0, 1, 2] as const) {
      const all: string[] = []; let won = 0; for (let seed = 1; seed <= 4; seed++) {
        const b = await hall(pair, seed, from[seed - 1]), { hero, hand, v, rng } = b; let seen: object | null = null, press = 0, next = 0, does = false, steamed = 0; v.onCue((c) => { if (c.what === 'hit') steamed++; });
        while (v.state === 'on' && b.t < 180) {
          const near = v.up.sort((p, q) => Math.hypot(p.pos.x - hero.pos.x, p.pos.z - hero.pos.z) - Math.hypot(q.pos.x - hero.pos.x, q.pos.z - hero.pos.z))[0], d = near ? Math.hypot(near.pos.x - hero.pos.x, near.pos.z - hero.pos.z) : 99, act = v.up.map((f) => f.act).find((a) => a && !a.over && a !== seen), n = v.due;
          if (near) b.look.yaw = Math.atan2(hero.pos.x - near.pos.x, hero.pos.z - near.pos.z); if (act) { seen = act; does = rng.next() < reads; press = Math.max(b.t + late, b.t + (act.tell.strikeAt - b.fight.time) - 0.14); } hand.release('interact');
          if (does && b.t > press) { does = false; hand.tap('parry'); } else if (n !== null && (d > 5 || !near)) { const at = v.at(n); if (b.go(at.x, at.z, 0.6)) hand.press('interact'); } else if (near && b.go(near.pos.x, near.pos.z, 1.7) && b.t > next) { next = b.t + (rng.next() < 0.3 ? 0.9 : 0.42); hand.tap(next - b.t > 0.8 ? 'heavy' : 'attack'); } b.step();
        }
        from[seed - 1] = Math.max(v.open, v.state === 'won' ? 0 : v.pair.wheels[0]!); sum[seed - 1]! += b.t; if (v.state === 'won') { won++; good[seed - 1]!++; } all.push(`${v.state} ${b.t.toFixed(0)} s, ${Math.round((100 * Math.max(0, b.fight.fighter.hp)) / b.fight.fighter.maxHp)} %, wheels ${v.open}, steam hit ${steamed}`);
      }
      console.log(`HALL ${_who}, ${v3(pair)}: ${all.join(' | ')}`); expect(won, `${_who} with ${v3(pair)}`).toBeGreaterThanOrEqual(_who === 'fair' ? 3 : 1);
    } console.log(`HALL ${_who}, all three: ${sum.map((x) => x.toFixed(0)).join(', ')} s, pairs won ${good.join(', ')}`);
  }, 240_000);
});
const v3 = (pair: 0 | 1 | 2): string => ['steam', 'water', 'dark'][pair]!;
