// Master Lo's fight (src/one/m10/lo.ts), played by hands that see late and miss things, and by hands that only know one button.
import { describe, expect, it } from 'vitest';
import { Hand } from '../../src/combat/bot';
import type { Action } from '../../src/core/input';
import { Rng } from '../../src/core/rng';
import { open, type Bout } from '../../src/kit/bout';
import { block } from '../../src/kit/grey';
import { M } from '../../src/metrics';
import { LoFight, type LoEvent } from '../../src/one/m10/lo';

const V = (x: number, z: number) => ({ x, y: 0, z });
const room = { id: 'lo', level: 10, yard: () => ({ solids: [block(-7, 7, -1, 0, -8, 7, 'floor'), block(-7, -6.4, 0, 3, -8, 7), block(6.4, 7, 0, 3, -8, 7), block(-7, 7, 0, 3, -8, -7.4), block(-7, 7, 0, 3, 6.4, 7)], spawn: { x: 0, y: 0, z: 4 }, facing: Math.PI }) } as unknown as Bout;
const WHERE = { at: V(0, -1.5), rack: V(0, -6.2), trough: V(-3.6, -5.6), wall: V(3.4, -6.4), half: 0.97, plates: [-4, -2, 0, 2, 4].flatMap((x) => [-3, -1, 1, 3].map((z) => V(x, z))) };
type Fight = Awaited<ReturnType<typeof bout>>;
async function bout(seed: number, tries = 0) {
  const s = await open(room, seed), told: { e: LoEvent; t: number }[] = [], hand = new Hand(), look = { yaw: 0, pitch: 0 }; let t = 0;
  const w = new LoFight(s.fight, { ...WHERE, tries, on: (e) => told.push({ e, t }) });
  return { ...s, w, told, hand, look, rng: new Rng(seed), get t() { return t; }, step() { hand.now += M.tick; s.fight.tick(hand, look); w.tick(); t += M.tick; }, count: (e: LoEvent['type']) => told.filter((x) => x.e.type === e).length };
}
function to(b: Fight, x: number, z: number, near = 0.2): boolean {
  const p = b.hero.pos, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), c = Math.cos(b.look.yaw), s = Math.sin(b.look.yaw), m = b.hand.move; m.x = m.y = 0; if (d < near) return true;
  m.x = (c * dx - s * dz) / d; m.y = (-s * dx - c * dz) / d; return false;
}
/** `heeds`: so many blows he sees coming; `late`: s until he acts on what he sees; `reads`: so many bright blades he strikes at; `wraps`: so many of those he has turned aside he takes; `brave`: so many of her light ones he goes into */
interface Who { heeds: number; late: number; reads: number; wraps: number; brave: number; only?: Action; stands?: boolean }
function player(b: Fight, o: Who): () => void {
  const { rng, w, hand, hero } = b, seen = new Map<object, { how: 'miss' | 'parry' | 'dodge' | 'heavy'; at: number }>(); let next = 0, bare = -1, met = -1, does = false, was = 0, reads = false, blades = -1, begun = 0;
  return () => {
    const { mind, foe } = w, { act } = foe, p = hero.pos, f = foe.pos, d = Math.hypot(p.x - f.x, p.z - f.z), { iron } = mind.look; b.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); hand.move.x = hand.move.y = 0;
    if (o.only) { if (!o.stands) to(b, f.x, f.z, 1.3); if (b.t > next) { hand.tap(o.only); next = b.t + 0.25; } return; }
    if (act && !act.tell.struck) {
      let q = seen.get(act); if (!q) { const id = act.a.id; seen.set(act, (q = { how: id === 'flick' && d < 2.8 && rng.next() < o.brave ? 'heavy' : rng.next() > o.heeds ? 'miss' : id === 'push' ? 'dodge' : 'parry', at: rng.range(0.08, 0.2) })); }
      const left = act.tell.strikeAt - b.fight.time;
      if (q.how === 'heavy' && left < 0.3) { hand.tap('heavy'); q.how = 'miss'; return; }
      if ((q.how === 'parry' || q.how === 'dodge') && left < q.at) { if (q.how === 'dodge') hand.move.x = 1; hand.tap(q.how); q.how = 'miss'; return; }
    }
    if (w.kept > was) { was = w.kept; met = b.t; does = rng.next() < o.wraps; }
    if (met >= 0) { if (b.t - met > o.late * 0.5) { if (does) hand.tap('heavy'); met = -1; } return; }
    if (w.plates.some((q) => q.soles('tao') > 0.35)) { const x = p.x > 2 ? -1 : 1; to(b, p.x + x * 2, p.z, 0); return; }
    bare = mind.bare ? (bare < 0 ? b.t : bare) : -1;
    if (bare >= 0 && b.t - bare > o.late) { to(b, f.x, f.z, 1.4); if (d < 2.1 && b.t > next) { hand.tap('attack'); next = b.t + 0.3; } return; }
    if (iron === 'soft' && w.stage === 1 && mind.does === 'fights') {
      const n = w.folded + w.dulled; if (n !== blades) { blades = n; reads = rng.next() < o.reads; begun = b.t + o.late + 0.6; }
      if (reads && b.t > begun) { to(b, f.x, f.z, 1.9); if (d < 2.8 && b.t > next && !act) { hand.tap('heavy'); next = b.t + 1; } return; }
    }
    if (d < 2) to(b, 2 * p.x - f.x, 2 * p.z - f.z, 0); else if (d > (w.stage === 3 ? 2.4 : 3.2)) to(b, f.x, f.z, 2.2);
  };
}
const played = async (seed: number, o: Who, tries = 0, secs = 240) => { const b = await bout(seed, tries), think = player(b, o), parts = [0, 0, 0]; while (b.w.state === 'on' && b.t < secs) { think(); b.step(); parts[b.w.stage - 1] += M.tick; } return { b, parts: parts.map(Math.round) }; };
const WHO = { knows: { heeds: 0.95, late: 0.15, reads: 1, wraps: 1, brave: 0.7 }, new: { heeds: 0.65, late: 0.4, reads: 0.6, wraps: 0.5, brave: 0.35 }, clumsy: { heeds: 0.42, late: 0.6, reads: 0.4, wraps: 0.35, brave: 0.3 } } as const satisfies Record<string, Who>;
async function table(who: keyof typeof WHO, many: number) {
  const all = [];
  for (let s = 1; s <= many; s++) { const t: number[] = []; let won = false, n = 0, last!: Awaited<ReturnType<typeof played>>; for (; n < 3 && !won; n++) { last = await played(s * 10 + n, WHO[who], n); won = last.b.w.state === 'won'; t.push(Math.round(last.b.t)); } const { w, fight } = last.b; all.push({ won, n, t, parts: last.parts, hp: Math.round(100 * Math.max(0, fight.fighter.hp) / fight.fighter.maxHp), stage: w.stage, folded: w.folded, dulled: w.dulled, kept: w.kept }); }
  console.log(`LO ${who}: won 1st ${all.filter((a) => a.won && a.n === 1).length}, 2nd ${all.filter((a) => a.won && a.n === 2).length}, 3rd ${all.filter((a) => a.won && a.n === 3).length}, never ${all.filter((a) => !a.won).length}\n` + all.map((a) => JSON.stringify(a)).join('\n')); return all;
}
const part = (a: { won: boolean; n: number }[], by: number): number => a.filter((x) => x.won && x.n <= by).length / a.length;
/** straight into the third part, with half a sword */
async function third(seed = 1) { const b = await bout(seed); b.w.breaks(); b.w.takes(); while (b.w.mind.look.iron !== 'good' && b.t < 12) b.step(); return b; }

describe('Master Lo', () => {
  it('falls to whoever knows her iron, and to somebody new and somebody clumsy within three tries', async () => {
    for (const a of await table('knows', 3)) { expect(a.won && a.n === 1).toBe(true); expect(Math.max(...a.parts)).toBeLessThan(75); }
    expect(part(await table('new', 6), 3)).toBeGreaterThanOrEqual(0.8); expect(part(await table('clumsy', 5), 3)).toBeGreaterThanOrEqual(0.6);
  }, 200_000);
  it('does not fall to one button', async () => {
    for (const [only, stands] of [['attack', false], ['heavy', false], ['parry', true]] as [Action, boolean][]) { const { b } = await played(3, { ...WHO.new, only, stands }, 0, 100); expect(b.w.state, only).not.toBe('won'); }
  }, 120_000);
  it('folds under a heavy blow while the iron is bright, and rings under the same blow once it is dull', async () => {
    const b = await bout(1); b.w.mind.look.heat = 1; const h = b.fight.fighter; const strike = async () => { for (let i = 0; i < 240; i++) { h.hp = h.maxHp; const p = b.hero.pos, f = b.w.foe.pos; b.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); to(b, f.x, f.z, 1.7); if (i % 60 === 30) b.hand.tap('heavy'); b.step(); if (b.count('folds') || b.count('rings')) return; } };
    await strike(); expect(b.count('folds')).toBe(1); expect(b.w.mind.look.iron).toBeNull();
    const c = await bout(1); c.w.mind.look.iron = 'dull'; for (let i = 0; i < 240 && !c.count('rings'); i++) { const p = c.hero.pos, f = c.w.foe.pos; c.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); to(c, f.x, f.z, 1.7); if (i % 60 === 30) c.hand.tap('heavy'); c.step(); } expect(c.count('rings')).toBeGreaterThan(0); expect(c.count('folds')).toBe(0);
  }, 60_000);
  it('breaks his sword whatever he does, and he goes on with half of it', async () => {
    const b = await bout(2); while (b.count('snaps') === 0 && b.t < 90) { b.fight.fighter.hp = b.fight.fighter.maxHp; b.step(); }
    expect(b.count('snaps')).toBe(1); expect(b.w.dulled).toBe(2); expect(b.w.less.blade).toBe('half'); expect(b.w.stage).toBe(2); expect(b.w.steam).toBe(1);
  }, 60_000);
  it('says by her clogs where she is, and by their stopping that she comes', async () => {
    const b = await bout(4); b.w.breaks(); while (b.told.filter((x) => x.e.type === 'swings').length < 3 && b.t < 30) { b.fight.fighter.hp = b.fight.fighter.maxHp; b.step(); }
    const at = b.told.map((x) => x.e.type), first = at.indexOf('swings'); expect(at.slice(0, first).filter((x) => x === 'clog').length).toBeGreaterThan(3); expect(at[first - 1]).toBe('hush');
  }, 60_000);
  it('lets half a sword through her wall only by the Break: he is hurt a little, and goes on', async () => {
    const b = await third(); let hurt = 0; b.fight.fighter.hp = b.fight.fighter.maxHp;
    for (let i = 0; i < 60 * 30 && !b.w.through; i++) { const p = b.hero.pos, f = b.w.foe.pos, { act } = b.w.foe; b.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); to(b, f.x, f.z, 1.5); if (act?.a.id === 'flick' && !act.tell.struck && act.tell.strikeAt - b.fight.time < 0.3) b.hand.tap('heavy'); b.step(); hurt = 1 - b.fight.fighter.hp / b.fight.fighter.maxHp; }
    expect(b.w.through).toBe(1); expect(hurt).toBeGreaterThan(0); expect(hurt).toBeLessThan(0.5);
    const c = await third(2); for (let i = 0; i < 60 * 20; i++) { c.fight.fighter.hp = c.fight.fighter.maxHp; const p = c.hero.pos, f = c.w.foe.pos; c.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); to(c, f.x, f.z, 1.2); if (i % 18 === 0) c.hand.tap('attack'); c.step(); } expect(c.w.through).toBe(0); expect(c.w.foe.hp).toBeGreaterThan(1);
  }, 60_000);
  it('leaves nothing of itself behind', async () => { const b = await bout(1); b.w.stop(); expect(b.fight.moves).toBeNull(); expect(b.fight.foes).toHaveLength(0); expect(b.fight.fighter.instead).toBeNull(); }, 60_000);
});
