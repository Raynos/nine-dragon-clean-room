// Lady Sung's two bets (src/one/m9/sung.ts), played by hands that see late and miss things, and by hands that only know one button.
import { describe, expect, it } from 'vitest';
import { Hand } from '../../src/combat/bot';
import type { Action } from '../../src/core/input';
import { Rng } from '../../src/core/rng';
import { open, type Bout } from '../../src/kit/bout';
import { block } from '../../src/kit/grey';
import { M } from '../../src/metrics';
import { Learned } from '../../src/mmo/hud/answers';
import { answer, pressNow } from '../../src/mmo/hud/target';
import { EASE } from '../../src/combat/ease';
import { CUTS, SungFight, type SungEvent, type SungSetup } from '../../src/one/m9/sung';

const V = (x: number, z: number) => ({ x, y: 0, z }), table = (x: number, z: number) => block(x - 0.75, x + 0.75, 0, 0.8, z - 0.75, z + 0.75);
const room = { id: 'sung', level: 9, yard: () => ({ solids: [block(-9.2, 9.2, -1, 0, -6.9, 6.9, 'floor'), block(-7.9, -7.2, 0, 0.8, -4.5, 4.5), block(7.2, 7.9, 0, 0.8, -4.5, 4.5), block(-7.2, 7.2, 0, 0.8, -5.2, -4.5), block(-7.2, 7.2, 0, 0.8, 4.5, 5.2), block(-9.7, -9.2, 0, 4, -7, 7), block(9.2, 9.7, 0, 4, -7, 7), block(-9.2, 9.2, 0, 4, -7.4, -6.9), block(-9.2, 9.2, 0, 4, 6.9, 7.4), table(-4.6, 0), table(4.6, 0)], spawn: { x: 0, y: 0, z: 3 }, facing: Math.PI }) } as unknown as Bout;
const WHERE = { at: V(0, -1), tables: [{ a: V(-3.2, 0), b: V(-6, 0) }, { a: V(3.2, 0), b: V(6, 0) }], lamp: { at: { x: 0, y: 3.8, z: 0 }, low: 1.75, yaw: 0.6 } };
async function bout(seed: number, o: Partial<SungSetup> = {}) {
  const s = await open(room, seed), told: { e: SungEvent; t: number }[] = [], hand = new Hand(), look = { yaw: 0, pitch: 0 }; let t = 0;
  const w = new SungFight(s.fight, { bet: 1, ...WHERE, ...o, on: (e) => told.push({ e, t }) });
  return { ...s, w, told, hand, look, rng: new Rng(seed), get t() { return t; }, step() { hand.now += M.tick; s.fight.tick(hand, look); w.tick(); t += M.tick; }, count: (e: SungEvent['type']) => told.filter((x) => x.e.type === e).length };
}
type Fight = Awaited<ReturnType<typeof bout>>;
function to(b: Fight, x: number, z: number, near = 0.2): boolean {
  const p = b.hero.pos, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), c = Math.cos(b.look.yaw), s = Math.sin(b.look.yaw), m = b.hand.move; m.x = m.y = 0; if (d < near) return true;
  m.x = (c * dx - s * dz) / d; m.y = (-s * dx - c * dz) / d; return false;
}
/** to her, round whatever table stands between; true: nothing does, and she is so near */
function round(b: Fight, near = 2.2): boolean {
  const p = b.hero.pos, f = b.w.foe.pos; if (b.fight.clear({ ...p, y: 1.2 }, { ...f, y: 1.2 })) return to(b, f.x, f.z, near);
  // (the corner of that table that is the shortest way, going on along its side)
  const side = Math.sign(p.x + f.x), z = (p.z + f.z < 0 ? -1 : 1) * 1.35, inner = side * 3.25, outer = side * 6; if (Math.abs(p.z) < 1.2) to(b, Math.abs(p.x - inner) < Math.abs(p.x - outer) ? inner : outer, z, 0.05); else to(b, f.x, z, 0.1); return false;
}
/** `reads`: so many strokes he tells right by her eyes; `late`: s until he acts on it; `lies`: so often he thinks of the False Cut when a heavy blow would do; `only`: this button, all the time */
interface Who { reads: number; late: number; lies: number; only?: Action }
function player(b: Fight, o: Who): () => void {
  const { rng, w, hand, hero } = b; let next = 0, saw: object | null = null, bait = false, falls = false, eyes = false, trusts = true, press = 0, does: 'parry' | 'dodge' | null = null, goes = 0;
  return () => {
    const p = hero.pos, f = w.foe.pos, d = Math.hypot(p.x - f.x, p.z - f.z), s = w.mind.stroke; b.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); hand.move.x = hand.move.y = 0;
    if (o.only) { to(b, f.x, f.z, 1.4); if (b.t > next) { hand.tap(o.only); next = b.t + 0.26; } return; }
    if (goes && b.t > goes) { goes = 0; hand.tap('attack'); return; }
    if (s && s !== saw) {
      // (told wrong, a lie is answered and the truth is not)
      saw = s; const { left } = w.mind.row!, right = rng.next() < o.reads, answers = right === s.true; does = answers ? (rng.next() < 0.7 ? 'parry' : 'dodge') : null; press = b.t + Math.max(o.late + rng.range(-0.05, 0.05), left - 0.14);
    }
    if (does && b.t > press) { if (does === 'dodge') hand.move.x = 1; hand.tap(does); does = null; return; }
    if (s) { round(b, 2.4); return; }
    // (she stands there open and is not: whoever does not see where her eyes are strikes)
    if (w.mind.bluff > 0 !== bait) { bait = !bait; falls = bait && rng.next() >= o.reads; }
    if (w.o.bet === 1) { if (w.mind.open > 0 || falls) { round(b, 1.7); if (d < 2.8 && b.t > next) { hand.tap('attack'); next = b.t + 0.35; } } else round(b, 2.4); return; }
    if (!round(b, 2.4)) return;
    // (and in the second bet, whether she would see his lie)
    if (w.mind.watches !== eyes) { eyes = !eyes; trusts = rng.next() < o.reads; if (!eyes) next = Math.max(next, b.t + o.late); }
    if (b.t > next && !w.foe.act && !(eyes && trusts)) { hand.tap('heavy'); if (rng.next() < o.lies) goes = b.t + rng.range(0.08, 0.2); next = b.t + 1.6; }
  };
}
const played = async (seed: number, o: Who, setup: Partial<SungSetup>, secs = 200) => { const b = await bout(seed, setup), think = player(b, o); while (b.w.state === 'on' && b.t < secs) { think(); b.step(); } return b; };
const WHO: Record<'knows' | 'new' | 'clumsy', Who> = { knows: { reads: 0.95, late: 0.16, lies: 1 }, new: { reads: 0.68, late: 0.25, lies: 0.5 }, clumsy: { reads: 0.55, late: 0.28, lies: 0.3 } };
async function tries(who: keyof typeof WHO, bet: 1 | 2, many: number) {
  const all = [];
  for (let s = 1; s <= many; s++) { const t: number[] = []; let won = false, n = 0, b!: Fight; for (; n < 3 && !won; n++) { b = await played(s * 10 + n, WHO[who], { bet, tries: n }); won = b.w.state === 'won'; t.push(Math.round(b.t)); } all.push({ won, n, t, hp: Math.round(100 * Math.max(0, b.fight.fighter.hp) / b.fight.fighter.maxHp), touches: b.w.touches, hops: b.count('hop') }); }
  console.log(`SUNG bet ${bet}, ${who}: won 1st ${all.filter((a) => a.won && a.n === 1).length}, 2nd ${all.filter((a) => a.won && a.n === 2).length}, 3rd ${all.filter((a) => a.won && a.n === 3).length}, never ${all.filter((a) => !a.won).length}\n` + all.slice(0, 6).map((a) => JSON.stringify(a)).join('\n')); return all;
}
const part = (a: { won: boolean; n: number }[], by: number): number => a.filter((x) => x.won && x.n <= by).length / a.length;

describe('Lady Sung', () => {
  it.each([1, 2] as const)('bet %i goes to whoever reads her, and to somebody new and somebody clumsy by the second try', async (bet) => {
    for (const a of await tries('knows', bet, 4)) expect(a.won && a.n === 1).toBe(true);
    expect(part(await tries('new', bet, 6), 2)).toBeGreaterThanOrEqual(0.8); expect(part(await tries('clumsy', bet, 6), 2)).toBeGreaterThanOrEqual(0.8);
  }, 240_000);
  it('does not go to one button', async () => {
    // (in the second bet she falls for a plain blow after six she has caught, so that nobody stands before her for good: that way is open to one button, and it is a long one)
    for (const bet of [1, 2] as const) for (const only of ['attack', 'heavy', 'parry', 'dodge'] as const) { const b = await played(3, { reads: 0, late: 0, lies: 0, only }, { bet }, 90); console.log(`ONLY ${only} in bet ${bet}: ${b.w.state} after ${b.t.toFixed(0)} s, hit ${b.count('hers')} times, touches ${b.w.touches}`); if (bet === 1 || only === 'parry' || only === 'dodge') expect(b.w.state, `${only} in bet ${bet}`).not.toBe('won'); else if (b.w.state === 'won') expect(b.t, `${only} in bet ${bet}`).toBeGreaterThan(45); }
  }, 120_000);
  it('has a false one before every true one, looks at his sword in it, and cannot be counted', async () => {
    const b = await bout(5), rows: boolean[][] = [];
    let row: object | null = null; while (b.t < 90) { b.fight.fighter.hp = b.fight.fighter.maxHp; b.step(); const { mind } = b.w, s = mind.stroke; if (!s) continue; expect(mind.look.eyes).toBe(s.true ? s.at : 'sword'); if (mind.row !== row) { row = mind.row; rows.push(mind.row!.strokes.map((x) => x.true)); } }
    expect(rows.length).toBeGreaterThan(12); for (const r of rows) { expect(r[0]).toBe(false); expect(r.slice(0, -1).every((x) => !x)).toBe(true); }
    expect(new Set(rows.map((r) => r.join())).size).toBeGreaterThan(2); expect(rows.some((r) => !r.at(-1))).toBe(true);
  }, 60_000);
  it('hits whoever puts his blade up against the false one, and is open to whoever waits for the true one', async () => {
    const against = async (lie: boolean) => { const b = await bout(7); let done: object | null = null; while (b.t < 12 && !b.count('hers') && b.w.mind.open <= 0) { const s = b.w.mind.stroke, p = b.hero.pos, f = b.w.foe.pos; b.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); if (s && s !== done && s.true !== lie && b.w.mind.row!.left < 0.12) { done = s; b.hand.tap('parry'); } b.step(); } return b; };
    expect((await against(true)).count('hers')).toBe(1); const b = await against(false); expect(b.count('hers')).toBe(0); expect(b.w.mind.open).toBeGreaterThan(0.9);
  }, 60_000);
  it('takes the third touch of the second bet away as it is on its way', async () => {
    const b = await played(4, WHO.knows, { bet: 2 }); expect(b.w.state).toBe('won'); expect(b.w.touches).toBe(2); expect(b.told.at(-1)!.e.type).toBe('dark'); expect(b.count('lamp')).toBe(1); expect(b.count('hop')).toBeGreaterThan(0);
    const at = b.told.find((x) => x.e.type === 'touch' && x.e.n === 2)!.t; expect(b.t - at).toBeGreaterThan(5);
  }, 60_000);
  it('lies with her guard too, once he has a touch: open, with her eyes on his sword. Struck at she answers; waited for she comes; and that one, turned aside, opens her', async () => {
    const after = async (strikes: boolean) => {
      const b = await bout(6), { mind } = b.w; b.w.touched(); let hit = 0, done: object | null = null, bluffs = 0, was = false; const seen = { eyes: new Set<string>(), answer: -1, from: -1 };
      while (b.t < 60 && mind.open <= 0) {
        const p = b.hero.pos, f = b.w.foe.pos, s = mind.stroke; b.fight.fighter.hp = b.fight.fighter.maxHp; b.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); round(b, 1.9); const bluff = mind.bluff > 0 && mind.look.stance === 'open'; /* (her pose comes when the short stop after the parry is over) */ if (bluff && !was) { bluffs++; seen.from = b.t; } was = bluff;
        if (bluff) { seen.eyes.add(mind.look.eyes); if (strikes && !hit && b.t > seen.from + 0.3) { hit = b.t; b.hand.tap('attack'); } }
        if (s?.true && bluffs && seen.answer < 0) seen.answer = b.t - seen.from; if (s?.true && s !== done && mind.row!.left < 0.12) { done = s; b.hand.tap('parry'); } b.step();
      } return { b, seen, bluffs };
    };
    for (const strikes of [true, false]) { const { b, seen, bluffs } = await after(strikes); expect(bluffs).toBe(1); expect([...seen.eyes]).toEqual(['sword']); expect(b.w.touches).toBe(1); expect(b.w.mind.open).toBeGreaterThan(0); expect(seen.answer).toBeGreaterThan(0); if (strikes) expect(seen.answer).toBeLessThan(1.4); else expect(seen.answer).toBeGreaterThan(1.4); }
  }, 60_000);
  it('looks out for his lie after the first touch of the second bet: sees it with her eyes on his sword, and goes for it when they are back on him', async () => {
    for (const sword of [true, false]) {
      let from = -1; const b = await stands(60, (x, near) => { const { mind } = x.w; if (!x.w.touches) { x.w.touched(); return true; } if (from >= 0) { if (x.t - from > 0.15 && x.t - from < 0.17) x.hand.tap('attack'); return x.t < from + 0.9; } if (near && mind.watches === sword) { expect(mind.look.eyes).toBe(sword ? 'sword' : 'him'); if (sword) expect(x.w.how).toBe('no'); x.hand.tap('heavy'); from = x.t; } return true; });
      expect(from).toBeGreaterThan(0); expect(b.count('fooled')).toBe(sword ? 0 : 1); expect(b.w.touches).toBe(sword ? 1 : 2);
    }
  }, 60_000);
  it('gives him the first blow if he counted right, and takes it if he did not', async () => {
    const his = await bout(2, { first: 'his' }); while (his.t < 5 && !his.count('touch')) { const p = his.hero.pos, f = his.w.foe.pos; his.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); to(his, f.x, f.z, 1.7); if (Math.hypot(p.x - f.x, p.z - f.z) < 2.4) his.hand.tap('attack'); his.step(); } expect(his.w.touches).toBe(1);
    const hers = await bout(2, { first: 'hers' }); while (hers.t < 6 && !hers.count('stroke')) hers.step(); const { e } = hers.told.find((x) => x.e.type === 'stroke')!; expect(e.type === 'stroke' && e.stroke.true).toBe(true);
  }, 60_000);
  // (for the sign over her, which says what to press: it must be true, and silent about a lie)
  it.each([[1, 'easy'], [1, 'normal'], [1, 'hard'], [2, 'easy'], [2, 'normal'], [2, 'hard']] as const)('bet %i, %s: the sign says parry only when she means it, and it still helps 0.25 s after it lights', async (bet, ease) => {
    const b = await bout(11, { bet }), learned = new Learned(), seen = { lie: 0, true: 0, answer: 0 }, late: number[] = []; b.fight.ease = EASE[ease]; b.fight.on((e) => learned.hears(e, b.fight)); const lit = { s: null as object | null, at: 0 }; let pressed: object | null = null, hers = 0, turned = 0; b.fight.on((e) => { if (e.type === 'parry') turned++; if (e.type === 'hurt') hers++; });
    while (b.t < 60 && turned < 8) {
      const { foe, mind } = b.w, p = b.hero.pos; b.fight.fighter.hp = b.fight.fighter.maxHp; b.look.yaw = Math.atan2(p.x - foe.pos.x, p.z - foe.pos.z); to(b, foe.pos.x, foe.pos.z, 2.2); if (bet === 2 && !foe.act && mind.fooledT <= 0 && b.t > 9 && Math.floor(b.t * 60) % 150 === 0) b.hand.tap('heavy');
      b.step(); learned.tick(M.tick, b.fight); const s = mind.stroke, act = foe.act; if (!s || !act || act.tell.done) continue;
      const says = answer(b.fight, act.a, foe)![0]; expect(says).toBe(s.true ? 'parry' : 'watch'); if (!s.true) { seen.lie++; continue; } seen[act.a.id === 'answer' ? 'answer' : 'true']++;
      if (lit.s !== s && pressNow(b.fight, foe)) { lit.s = s; lit.at = b.t; late.push(act.tell.strikeAt - b.fight.time); } if (lit.s === s && pressed !== s && b.t >= lit.at + 0.25) { pressed = s; b.hand.tap('parry'); }
    }
    console.log(`SIGN bet ${bet} ${ease}: turned ${turned}, hit ${hers}, lit ${Math.min(...late).toFixed(2)} to ${Math.max(...late).toFixed(2)} s before, answers ${seen.answer > 0}`);
    expect(seen.lie).toBeGreaterThan(0); expect(turned).toBeGreaterThanOrEqual(4); expect(hers).toBe(0); expect(learned.knows(b.fight, b.w.foe, { ...CUTS.row, ...CUTS.meant })).toBe(true);
  }, 60_000);
  /** the second bet from where she stands and lets him come: he goes to her, and does what `hands` says with every picture, of which there are so many a second. What he presses is known with the next picture */
  const stands = async (rate: number, hands: (b: Fight, near: boolean) => boolean, secs = 60, seed = 3, thumb = false) => {
    const b = await bout(seed, { bet: 2 }); b.fight.thumb = thumb; let on = true;
    while (on && b.t < secs && b.w.state === 'on') { const p = b.hero.pos, f = b.w.foe.pos; b.fight.fighter.hp = b.fight.fighter.maxHp; b.hero.stamina = 100; b.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); const near = round(b, 2.2) && b.w.mind.stands && !b.w.foe.act; on = hands(b, near); for (let n = 60 / rate; n > 0; n--) b.step(); }
    return b;
  };
  it.each([60, 30, 15])('leaves him 0.3 s and more to let a heavy blow go, at %i pictures a second', async (rate) => {
    const works: number[] = []; for (const after of [0.02, 0.1, 0.2, 0.3, 0.35, 0.6]) {
      let from = -1, let_ = false; const b = await stands(rate, (x, near) => { if (from < 0) { if (near) { x.hand.tap('heavy'); from = x.t; } } else if (!let_ && x.t - from >= after - 1e-6) { let_ = true; x.hand.tap('attack'); } return x.t < from + 1.2 || from < 0; }); if (b.count('fooled')) works.push(after);
    } console.log(`LIE at ${rate} pictures a second: works`, works.join(' ')); expect(works.slice(0, 4)).toEqual([0.02, 0.1, 0.2, 0.3]); expect(works).not.toContain(0.6);
  }, 120_000);
  it('says how at the start, and again after the third blow she has caught; after the sixth she falls for a plain one', async () => {
    const said: string[] = [], blows: { how: string; caught: number }[] = []; let next = 0;
    const b = await stands(60, (x, near) => { if (said.at(-1) !== x.w.how) said.push(x.w.how); if (near && x.t > next) { blows.push({ how: x.w.how, caught: x.w.mind.caught }); x.hand.tap('heavy'); next = x.t + 1.6; } return x.w.touches < 1; }, 90);
    expect(blows[0]!.how).toBe('begin'); expect(said.slice(0, 4)).toEqual(['no', 'begin', 'let go', 'no']); expect(blows.filter((x) => x.caught > 0 && x.caught < 3).every((x) => x.how === 'no')).toBe(true); expect(blows.filter((x) => x.caught >= 3).every((x) => x.how === 'begin')).toBe(true);
    expect(b.w.touches).toBe(1); expect(b.count('fooled')).toBe(0); expect(Math.max(...blows.map((x) => x.caught))).toBe(6); console.log(`HOW a plain blow lands after ${b.t.toFixed(0)} s, ${blows.length} blows`);
  }, 60_000);
  it('can be done with one thumb: held down it is the heavy blow, let go it is the lie', async () => {
    let words = ''; const b = await stands(30, (x, near) => { if (x.w.offer) words += `${x.w.offer.text} `; if (x.w.how === 'let go') x.hand.release('attack'); else if (near && x.w.how === 'begin') x.hand.press('attack'); return !x.count('touch'); }, 40, 3, true);
    expect(b.count('fooled')).toBe(1); expect(b.w.touches).toBe(1); expect(words).toMatch(/Hold .*Let go/); expect(words).not.toMatch(/click|button [A-Z]\b/i);
  }, 60_000);
  it('leaves nothing of herself behind', async () => { const b = await bout(1); b.w.stop(); expect(b.fight.moves).toBeNull(); expect(b.fight.foes).toHaveLength(0); }, 60_000);
});
