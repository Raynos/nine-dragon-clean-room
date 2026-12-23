// The fight in the beam (src/one/m13/showtime.ts): the crowd is always right, it speaks early enough, and two minutes are to be won.
import { describe, expect, it } from 'vitest';
import { Hand } from '../../src/combat/bot';
import { Rng } from '../../src/core/rng';
import { open, type Bout } from '../../src/kit/bout';
import { block } from '../../src/kit/grey';
import { M } from '../../src/metrics';
import { SHOW, Showtime, sideOf, type ShowEvent } from '../../src/one/m13/showtime';

const gantry = { id: 'beam', level: 13, yard: () => ({ solids: [block(-13, 13, -1, 0, -3.5, 3.5, 'floor'), block(-13, 13, 0, 4, -4, -3.5), block(-13, 13, 0, 4, 3.5, 4), block(-13.5, -13, 0, 4, -4, 4), block(13, 13.5, 0, 4, -4, 4)], spawn: { x: 0, y: 0, z: 0 }, facing: 0 }) } as unknown as Bout;
type Said = Extract<ShowEvent, { type: 'shout' }> & { t: number; yaw: number; x: number; z: number };
async function show(seed: number, tries = 0) {
  const s = await open(gantry, seed), told: ShowEvent[] = [], said: Said[] = [], hand = new Hand(), look = { yaw: 0, pitch: 0 }; let t = 0;
  const w = new Showtime(s.fight, { ends: [{ x: -11, y: 0, z: 0 }, { x: 11, y: 0, z: 0 }], tries, on: (e) => { told.push(e); if (e.type === 'shout') said.push({ ...e, t, yaw: look.yaw, x: e.foe.pos.x - s.hero.pos.x, z: e.foe.pos.z - s.hero.pos.z }); } });
  return { ...s, w, told, said, hand, look, rng: new Rng(seed), get t() { return t; }, step() { hand.now += M.tick; s.fight.tick(hand, look); w.tick(look.yaw); t += M.tick; } };
}
type Show = Awaited<ReturnType<typeof show>>;
/** Looks at the nearest one and cuts. `hears`: of the shouts, how many he answers by turning round and parrying */
function plays(b: Show, o: { hears: number; heeds: number; late: number }): () => void {
  let next = 0, turn: { foe: Show['w']['men'][number]; until: number } | null = null, heard = 0; const plan = new Map<object, number | null>();
  return () => {
    const h = b.hero.pos, { hand } = b, near = b.w.men.filter((f) => f.alive && !f.gone && !f.yielded).sort((p, q) => Math.hypot(p.pos.x - h.x, p.pos.z - h.z) - Math.hypot(q.pos.x - h.x, q.pos.z - h.z)); hand.move.x = hand.move.y = 0;
    for (; heard < b.said.length; heard++) if (b.rng.next() < o.hears) turn = { foe: b.said[heard].foe, until: b.t + 1.2 }; if (turn && (b.t > turn.until || !turn.foe.alive)) turn = null; const f = turn?.foe ?? near[0]; if (!f) return;
    b.look.yaw = Math.atan2(h.x - f.pos.x, h.z - f.pos.z); const d = Math.hypot(f.pos.x - h.x, f.pos.z - h.z);
    for (const m of near) { const a = m.act; if (!a || a.tell.struck || a.tell.done) continue; if (!plan.has(a.tell)) plan.set(a.tell, (sideOf(h, m.pos, b.look.yaw) === null || turn?.foe === m) && b.rng.next() < o.heeds ? b.rng.range(0.06, 0.18) : null); const p = plan.get(a.tell); if (p != null && a.tell.strikeAt - b.fight.time < p) { plan.set(a.tell, null); hand.tap(a.a.heavy ? 'dodge' : 'parry'); if (a.a.heavy) hand.move.x = 1; return; } if (p != null && a.tell.strikeAt - b.fight.time < 0.4) return; }
    if (d > 1.7) hand.move.y = 1; else if (b.t > next) { hand.tap(b.rng.next() < 0.25 ? 'heavy' : 'attack'); next = b.t + b.rng.range(o.late, o.late + 0.4); }
  };
}
const played = async (seed: number, o: Parameters<typeof plays>[1], tries = 0) => {
  const b = await show(seed, tries), think = plays(b, o), tells = new Set<object>(), dark = new Set<object>(), count = { landed: 0, blows: 0, unseen: 0, hurt: 0, shouts: 0, busy: 0, lost: 0 }; let hp = b.fight.fighter.hp; b.fight.on((e) => { if (e.type === 'hurt') { count.hurt++; if (e.tell && dark.has(e.tell)) count.landed++; } });
  while (b.w.state === 'on' && b.t < 260) { think(); b.step(); let up = 0; count.lost += Math.max(0, hp - b.fight.fighter.hp); hp = b.fight.fighter.hp; for (const f of b.w.men) { if (f.alive && !f.gone && !f.yielded) up++; if (f.act && !tells.has(f.act.tell)) { tells.add(f.act.tell); count.blows++; if (sideOf(b.hero.pos, f.pos, b.look.yaw)) { count.unseen++; dark.add(f.act.tell); } } } count.busy += up ? M.tick : 0; }
  count.shouts = b.said.length; count.busy = Math.round(count.busy); count.lost = Math.round((100 * count.lost) / b.fight.fighter.maxHp); return Object.assign(b, { count });
};
describe('Showtime', () => {
  it('knows left from behind, and says nothing of what he can see', () => {
    const o = { x: 0, y: 0, z: 0 }, at = (x: number, z: number, y = 0) => sideOf(o, { x, y, z }, 0); // (he looks along -z, so his left is -x)
    expect(at(0, -3)).toBeNull(); expect(at(1, -3)).toBeNull(); expect(at(-3, 0)).toBe('left'); expect(at(3, 0)).toBe('right'); expect(at(0, 3)).toBe('behind'); expect(at(0.5, -1, 4)).toBe('head');
  });
  it('is always right, and early enough to turn round', async () => {
    let shouts = 0, blows = 0; for (let seed = 1; seed <= 3; seed++) {
      const b = await show(seed), at = new Map<object, number>(); b.fight.fighter.maxHp = b.fight.fighter.hp = 1e6; b.fight.on((e) => { if (e.type === 'hurt') at.set(e.tell, b.t); });
      const tells = new Map<object, { t: number; side: ReturnType<typeof sideOf>; foe: object }>(); while (b.t < 60) { for (const f of b.w.men) if (f.act && !tells.has(f.act.tell)) tells.set(f.act.tell, { t: b.t, side: sideOf(b.hero.pos, f.pos, 0), foe: f }); b.step(); }
      for (const s of b.said) { shouts++; if (s.side === 'head') continue; expect(sideOf({ x: 0, y: 0, z: 0 }, { x: s.x, y: 0, z: s.z }, s.yaw)).toBe(s.side); }
      for (const [tell, hit] of at) { const q = tells.get(tell); if (!q || (q.side !== 'left' && q.side !== 'behind')) continue; const s = b.said.find((x) => x.foe === q.foe && x.t >= q.t - 0.05 && x.t <= hit); if (!s) continue; blows++; expect(hit - s.t).toBeGreaterThan(0.4); }
    }
    expect(shouts).toBeGreaterThan(5); expect(blows).toBeGreaterThan(2);
  }, 60_000);
  it('is won by whoever listens to them, and hurts whoever does not', async () => {
    const row = async (hears: number) => { const sum = { fights: 0, won: 0, unseen: 0, landed: 0, lost: 0 }; for (let s = 1; s <= 10; s++) { const b = await played(s * 10, { hears, heeds: 0.6, late: 0.4 }); sum.fights++; if (b.w.state === 'won') sum.won++; sum.unseen += b.count.unseen; sum.landed += b.count.landed; sum.lost += b.count.lost; } console.log(`BEAM hears ${hears}: ${JSON.stringify(sum)}`); return sum; };
    const hears = await row(0.8), deaf = await row(0); expect(hears.won).toBeGreaterThanOrEqual(8); expect(hears.unseen).toBeGreaterThan(30); expect(hears.landed / hears.unseen).toBeLessThan((0.75 * deaf.landed) / deaf.unseen);
  }, 150_000);
  it('says of every blow what answers it, and a press 0.25 s after the sign is in time', async () => {
    const met: Record<string, Record<string, string[]>> = {};
    for (const does of ['parry', 'dodge'] as const) for (const who of ['baton', 'flank', 'shield'] as const) {
      const b = await show(7); b.w.tick = () => {}; b.w.comes(who, 0, false); const { fighter } = b.fight; fighter.maxHp = fighter.hp = 1e6; const pressed = new Set<object>(), names = new Map<object, string>(), hit = new Set<object>(), parried = new Set<object>(); let free = 0;
      b.fight.on((e) => { if (e.type === 'hurt' && e.tell) hit.add(e.tell); if (e.type === 'parry') parried.add(e.tell); });
      while (b.t < 45) {
        b.hand.move.x = b.hand.move.y = 0; const next = b.w.men.map((f) => f.act).filter((a) => a && !a.tell.struck && !a.tell.done).sort((p, q) => p!.tell.strikeAt - q!.tell.strikeAt)[0];
        if (next && !pressed.has(next.tell) && b.t > free) { b.look.yaw = Math.atan2(b.hero.pos.x - next.tell.foe.pos.x, b.hero.pos.z - next.tell.foe.pos.z); if (next.tell.strikeAt - b.fight.time <= 0.17) { pressed.add(next.tell); expect(next.a.does).toBe('parry'); names.set(next.tell, `${who} ${next.a.id}`); b.hand.tap(does); if (does === 'dodge') b.hand.move.x = 1; free = b.t + 0.9; } }
        b.step();
      }
      for (const [tell, name] of names) ((met[name] ??= {})[does] ??= []).push(parried.has(tell) ? 'parried' : hit.has(tell) ? 'HIT' : 'missed');
    }
    expect(Object.keys(met).sort()).toEqual(['baton high', 'baton swing', 'flank high', 'flank swing', 'shield poke', 'shield shove']);
    for (const [name, by] of Object.entries(met)) { expect(by.parry.length, name).toBeGreaterThan(2); expect(by.parry.every((x) => x === 'parried'), name).toBe(true); expect(by.dodge?.includes('HIT') ?? false, name).toBe(false); }
  }, 60_000);
  it('lets him see where he is before the first blow lands', async () => {
    const all: number[] = []; for (let seed = 1; seed <= 6; seed++) for (const yaw of [0, Math.PI]) { const b = await show(seed); let hit = -1; b.look.yaw = yaw; b.fight.on((e) => { if (e.type === 'hurt' && hit < 0) hit = b.t; }); while (b.t < 12 && hit < 0) b.step(); all.push(+hit.toFixed(1)); expect(hit).toBeGreaterThan(SHOW.calm); }
    console.log(`FIRST BLOW ${all.join(' ')}`);
  }, 60_000);
  it('leaves nobody behind', async () => { const b = await show(1); while (b.t < 20) b.step(); expect(b.fight.foes.length).toBeGreaterThan(0); b.w.stop(); expect(b.fight.foes).toHaveLength(0); expect(SHOW.secs).toBe(120); });
});
