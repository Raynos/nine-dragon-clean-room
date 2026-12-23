// Old Sze's fight (src/one/m15/sze.ts), played by hands that see late and miss things: the lead, the loose planks, the haul, and the end that comes only to
// whoever does not climb back.
import { describe, expect, it } from 'vitest';
import { Hand } from '../../src/combat/bot';
import { Rng } from '../../src/core/rng';
import type { Solid } from '../../src/core/place';
import { open, type Bout } from '../../src/kit/bout';
import { block } from '../../src/kit/grey';
import type { Ledge } from '../../src/kit/lines';
import { M } from '../../src/metrics';
import { planksOf, plankName, SzeFight, type SzeEvent } from '../../src/one/m15/sze';

const PATH: Ledge = { at: { x: 0, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 }, out: { x: 1, y: 0, z: 0 }, half: 8, wide: 1.5 };
const planks: Solid[] = Array.from({ length: planksOf(PATH) }, (_, n) => ({ ...block(0, PATH.wide, -0.12, 0, n - PATH.half, n + 1 - PATH.half, 'floor'), of: plankName(n) }));
const room = { id: 'sze', level: 15, yard: () => ({ solids: [...planks, ...[-1, 1].flatMap((k) => { const e = (d: number): number => k * (PATH.half + d), q = (a: number, b: number, y0: number, y1: number, tone: 'floor' | 'wall'): Solid => block(0, PATH.wide, y0, y1, Math.min(e(a), e(b)), Math.max(e(a), e(b)), tone); return [q(0, 1.6, -0.4, 0, 'floor'), q(1.6, 2, 0, 4, 'wall')]; }), block(-0.5, 0, -14, 8, -14, 14), block(0, 40, -15, -14, -14, 14, 'floor')], spawn: { x: 0.7, y: 0, z: -5 }, facing: 0 }) } as unknown as Bout;
type Fight = Awaited<ReturnType<typeof bout>>;
async function bout(seed: number, tries = 0) {
  const s = await open(room, seed), told: { e: SzeEvent['type']; t: number }[] = [], hand = new Hand(), look = { yaw: Math.PI, pitch: 0 }; let t = 0;
  const w = new SzeFight(s.fight, s.hero, { path: PATH, she: 0, tries, on: (e) => told.push({ e: e.type, t }) });
  return { ...s, w, told, hand, look, rng: new Rng(seed), get t() { return t; }, low: 0, step() { hand.now += M.tick; this.low = Math.min(this.low, s.hero.pos.y); s.fight.tick(hand, look); w.tick(hand.isHeld('grapple')); t += M.tick; }, count: (e: SzeEvent['type']) => told.filter((x) => x.e === e).length };
}
/** heeds: how many of the blows he answers; late: how much later than best (s); climbs: always climbs back, also at the end */
interface Who { heeds: number; late: number; climbs?: boolean; idle?: boolean }
function player(b: Fight, o: Who): () => void {
  const { w, hand, hero, rng } = b; let seen: unknown = null, does = '', at = 0, next = 0, hung = 0;
  return () => {
    hand.move.x = hand.move.y = 0; hand.release('grapple'); if (o.idle) return; const r = w.rope, h = r.rel(hero.pos), s = r.rel(w.foe.pos), d = s.s - h.s, way = Math.sign(d) || 1;
    b.look.yaw = way > 0 ? Math.PI : 0;
    if (r.has) { hung += M.tick; if ((!r.comes || o.climbs) && hung > 0.8 && !r.up) hand.tap('jump'); return; } hung = 0;
    if (w.winds >= 0) { if (w.winds > 0.35 + o.late && o.heeds > 0.4) hand.press('grapple'); return; }
    const act = w.foe.act;
    if (act && !act.over) {
      if (act !== seen) { seen = act; does = rng.next() < o.heeds ? act.a.does ?? '' : 'miss'; at = 0.17 - o.late * 0.25 * rng.next(); }
      const left = act.tell.strikeAt - w.fight.time; if (left > 0 && left < at) { if (does === 'jump') hand.tap('jump'); if (does === 'parry') hand.tap('parry'); does = 'miss'; } return;
    }
    // on to her while she is open, and to where he can stand else; out in the middle of the planks, never at the edge
    const soft = w.open > 0.1 || r.braced, want = soft ? 1.5 : 4.4, n = w.plankAt(h.s), side = 0.7 - h.o; hand.move.y = Math.abs(d) > want ? 1 : Math.abs(d) < want - 0.8 && !soft && w.planks[n - way] === 'whole' ? -1 : 0;
    if (w.planks[n] === 'loose' && !hand.move.y) hand.move.y = w.planks[n + way] === 'whole' ? 1 : -1; hand.move.x = Math.abs(side) > 0.15 ? Math.sign(-side * way) * 0.5 : 0; if (w.planks[n + way] === 'gone' && hand.move.y > 0 && hero.grounded) hand.tap('jump');
    if (soft && Math.abs(d) < 2.4 && b.t > next) { hand.tap('attack'); next = b.t + 0.3; }
  };
}
const WHO = { knows: { heeds: 0.95, late: 0.1 }, new: { heeds: 0.68, late: 0.3 }, clumsy: { heeds: 0.5, late: 0.45 }, climbs: { heeds: 0.95, late: 0.1, climbs: true }, idle: { heeds: 0, late: 0, idle: true } } satisfies Record<string, Who>;
const played = async (seed: number, o: Who, tries = 0, secs = 130) => { const b = await bout(seed, tries), think = player(b, o); while (b.w.state === 'on' && b.t < secs) { think(); b.step(); } return b; };
async function table(who: keyof typeof WHO, many: number) {
  const all = [];
  for (let s = 1; s <= many; s++) { const t: number[] = []; let won = false, n = 0, b!: Fight; for (; n < 3 && !won; n++) { b = await played(s * 10 + n, WHO[who], n); won = b.w.state === 'won'; t.push(Math.round(b.t)); } all.push({ won, n, t, part: b.w.part, foe: Math.round((100 * b.w.foe.hp) / b.w.foe.maxHp), hp: Math.round((100 * Math.max(0, b.fight.fighter.hp)) / b.fight.fighter.maxHp), over: b.w.rope.mine, hauls: b.w.hauls, drags: b.w.drags, loose: b.count('loose'), falls: b.count('falls'), leads: b.count('lands'), swings: b.count('swings'), low: +b.low.toFixed(1) }); }
  console.log(`SZE ${who}: won 1st ${all.filter((a) => a.won && a.n === 1).length}, 2nd ${all.filter((a) => a.won && a.n === 2).length}, 3rd ${all.filter((a) => a.won && a.n === 3).length}, never ${all.filter((a) => !a.won).length} of ${many}\n` + all.map((a) => JSON.stringify(a)).join('\n')); return all;
}
describe('Old Sze', () => {
  it('is beaten at once by whoever knows her, and by a new hand at the first, the second or the third try; and nobody wins without the haul', { timeout: 110_000 }, async () => {
    const a = await table('knows', 2), b = await table('new', 4); expect(a.every((x) => x.won && x.n === 1)).toBe(true); expect(b.filter((x) => x.won).length).toBe(4); expect(b.some((x) => x.n > 1), 'she is no gift').toBe(true); for (const x of [...a, ...b]) expect(x.hauls, 'hauls').toBeGreaterThan(0); for (const x of [...a, ...b]) expect(x.low, 'the rope has him also when he goes through a hole').toBeGreaterThan(-3.6);
  });
  it('is quiet for as long as the sign stands before the lead lands, every time', { timeout: 40_000 }, async () => {
    const b = await played(3, WHO.knows, 0, 40), stops = b.told.filter((x) => x.e === 'quiet').map((x) => x.t), lands = b.told.filter((x) => x.e === 'lands').map((x) => x.t); expect(stops.length).toBeGreaterThan(3);
    for (const q of stops) { const l = lands.find((x) => x > q); if (l) expect(l - q).toBeGreaterThan(0.38); }
  });
  it('beats whoever stands there, and does not end for one who always climbs back', { timeout: 80_000 }, async () => {
    expect((await played(1, WHO.idle)).w.state).toBe('lost'); expect((await played(2, WHO.climbs, 0, 150)).w.state).not.toBe('won');
  });
});
