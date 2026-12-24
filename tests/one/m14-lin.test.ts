// Doctor Lin's fight (src/one/m14/lin.ts), played by hands that see late and miss things, and by hands that only know one button.
import { describe, expect, it } from 'vitest';
import { Hand } from '../../src/combat/bot';
import { Rng } from '../../src/core/rng';
import { open, type Bout } from '../../src/kit/bout';
import { block } from '../../src/kit/grey';
import { M } from '../../src/metrics';
import { EVERY } from '../../src/kit/breath';
import { SLEEP, Sleeper } from '../../src/one/m14/breath';
import { LinFight, type LinEvent } from '../../src/one/m14/lin';
import { WHITE } from '../../src/one/m14/white';
import { player, WHO, world, type Who } from './m14-player';

const V = (x: number, z: number) => ({ x, y: 0, z });
const room = { id: 'lin', level: 14, yard: () => ({ solids: [block(-6, 6, -1, 0, -5.5, 5.5, 'floor'), block(-6, -5.5, 0, 3.4, -5.5, 5.5), block(5.5, 6, 0, 3.4, -5.5, 5.5), block(-6, 6, 0, 3.4, -5.5, -5), block(-6, 6, 0, 3.4, 5, 5.5), block(-1.05, 1.05, 0, 0.95, -0.42, 0.42)], spawn: V(0, 3.4), facing: Math.PI }) } as unknown as Bout;
type Fight = Awaited<ReturnType<typeof bout>>;
async function bout(seed: number, tries = 0) {
  const s = await open(room, seed), told: { e: LinEvent['type']; t: number }[] = [], hand = new Hand(), look = { yaw: 0, pitch: 0 }; let t = 0;
  const w = new LinFight(s.fight, { at: V(0, -1.5), table: WHITE.table, tries, on: (e) => told.push({ e: e.type, t }) });
  return { ...s, w, told, hand, look, rng: new Rng(seed), get t() { return t; }, step() { hand.now += M.tick; s.fight.tick(hand, look); w.tick(); t += M.tick; }, count: (e: LinEvent['type']) => told.filter((x) => x.e === e).length };
}
const played = async (seed: number, o: Who, tries = 0, secs = 260) => { const b = await bout(seed, tries), think = player(b, o); while (b.w.state === 'on' && b.t < secs) { think(); b.step(); } return b; };
async function table(who: keyof typeof WHO, many: number) {
  const all = [];
  for (let s = 1; s <= many; s++) {
    const t: number[] = []; let won = false, n = 0, b!: Fight; for (; n < 3 && !won; n++) { b = await played(s * 10 + n, WHO[who], n); won = b.w.state === 'won'; t.push(Math.round(b.t)); }
    all.push({ won, n, t, hp: Math.round((100 * Math.max(0, b.fight.fighter.hp)) / b.fight.fighter.maxHp), stage: b.w.stage, pulls: b.w.pulls, wards: b.w.wards, opens: b.w.opens, caught: b.w.caught });
  }
  console.log(`LIN ${who}: won 1st ${all.filter((a) => a.won && a.n === 1).length}, 2nd ${all.filter((a) => a.won && a.n === 2).length}, 3rd ${all.filter((a) => a.won && a.n === 3).length}, never ${all.filter((a) => !a.won).length} of ${many}\n` + all.map((a) => JSON.stringify(a)).join('\n')); return all;
}

describe('the breath', () => {
  it('goes in, clicks, goes out, and is never faster than half awake', () => {
    const b = new Sleeper(); let clicks = 0; for (let i = 0; i < Math.round((EVERY * 10) / M.tick); i++) { b.goes(); if (b.clicks) { clicks++; expect(b.swell).toBeGreaterThan(0.98); } } expect(clicks).toBe(10);
    for (let i = 0; i < 20; i++) b.stirs(0.4); b.goes(); expect(b.lasts).toBeCloseTo(EVERY / SLEEP.woken); for (let i = 0; i < 13 / M.tick; i++) b.goes(); expect(b.lasts).toBeCloseTo(EVERY);
  });
});
describe('Doctor Lin', () => {
  it('comes only as he breathes out', async () => {
    const b = await bout(1); let was: object | null = null, n = 0; while (b.t < 30) { b.fight.fighter.hp = b.fight.fighter.maxHp; const { act } = b.w.foe; if (act && act !== was) { was = act; n++; expect(b.w.breath.out).toBe(true); } b.step(); }
    expect(n).toBeGreaterThan(5);
  }, 60_000);
  it('falls to whoever knows her, and to somebody new within three tries', async () => {
    for (const a of await table('knows', 2)) expect(a.won && a.n === 1).toBe(true);
    const all = await table('new', 5); expect(all.every((a) => a.won)).toBe(true); expect(all.filter((a) => a.n === 1).length).toBeGreaterThanOrEqual(2);
    expect((await table('clumsy', 3)).filter((a) => a.won).length).toBeGreaterThanOrEqual(2);
  }, 240_000);
  it('does not fall to cuts alone, and is hard for whoever never turns his dead side away', async () => {
    for (const a of await table('cuts', 1)) expect(a.won).toBe(false);
    const all = await table('square', 2); expect(all.filter((a) => a.won && a.n === 1).length).toBeLessThanOrEqual(1);
  }, 240_000);
  // The sign over her lights .42 s before the blow (src/mmo/hud): whoever presses what it says a quarter of a second later is not hurt, with both arms and with one
  it.each([['both arms', null, false], ['the left one dead, standing square', 'left', false], ['the left one dead, side on', 'left', true], ['the right one dead, side on', 'right', true]] as const)('has a sign that is true: %s', async (_n, dead, turns) => {
    const b = await bout(7), { hand, hero, fight, w } = b; let hurts = 0, cuts = 0, was: object | null = null, says: string | null = null, did = false; const said = new Set<string>(); fight.on((e) => { if (e.type === 'hurt') hurts++; });
    if (dead) { w.stage = 2; w.less.numbs(dead); }
    while (cuts < 13 && b.t < 90) {
      fight.fighter.hp = fight.fighter.maxHp; w.foe.hp = w.foe.maxHp; const p = hero.pos, f = w.foe.pos, { act } = w.foe, to = Math.atan2(f.x - p.x, f.z - p.z); b.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); hand.move.x = hand.move.y = 0;
      if (act && act !== was) { was = act; cuts++; says = null; did = false; if (cuts === 2) hurts = 0; }
      if (act && !act.tell.struck) { const left = act.tell.strikeAt - fight.time; if (turns && left < 0.75) { const a = to + (dead === 'left' ? 0.5 : -0.5); world(b, Math.sin(a), Math.cos(a)); } if (left <= 0.42 && !says) { says = act.a.does ?? 'none'; if (cuts > 1) said.add(says); } if (left <= 0.17 && !did) { did = true; if (says === 'dodge') { hand.move.x = 1; hand.move.y = 0; } hand.tap(says as 'parry' | 'dodge'); } }
      b.step();
    }
    console.log(`SIGN ${_n}: ${[...said].join(' ')}, hurt ${hurts} of ${cuts - 1}`); expect(cuts).toBe(13); expect(hurts).toBeLessThanOrEqual(1); if (!dead || turns) expect(said).toContain('parry'); else expect(said).toContain('dodge');
  }, 60_000);
  it('leaves nothing of itself behind', async () => { const b = await bout(1); b.w.less.numbs('left'); for (let i = 0; i < 200; i++) b.step(); b.w.stop(); expect(b.fight.moves).toBeNull(); expect(b.fight.foes).toHaveLength(0); expect(b.fight.fighter.instead).toBeNull(); }, 60_000);
});
describe('how she stands', () => {
  it('says each thing that happens to her: about to come, warded, past him, the needle, and done', { timeout: 60_000 }, async () => {
    const seen = new Set<string>(); for (let seed = 11; seed < 15 && !seen.has('done'); seed++) { const b = await bout(seed), think = player(b, WHO.knows); while (b.w.state === 'on' && b.t < 200) { think(); b.step(); seen.add(b.w.mind.look.stance ?? ''); } if (b.w.state === 'won') { b.step(); seen.add(b.w.mind.look.stance ?? ''); } }
    for (const s of ['stands', 'sees', 'comes', 'open', 'met', 'jab', 'done']) expect([...seen]).toContain(s);
  });
});
