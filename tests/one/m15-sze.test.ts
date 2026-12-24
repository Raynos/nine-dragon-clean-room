// Old Sze's fight (src/one/m15/sze.ts), played by hands that see late and miss things: the lead, the loose planks, the haul, and the end that comes only to
// whoever does not climb back.
import { describe, expect, it } from 'vitest';
import { Hand } from '../../src/combat/bot';
import { Rng } from '../../src/core/rng';
import { open, type Bout } from '../../src/kit/bout';
import { M } from '../../src/metrics';
import { drawPath, PATH, planks } from '../../src/one/m15/path';
import { Set4 } from '../../src/look/hall/build';
import { SzeFight, type SzeEvent } from '../../src/one/m15/sze';
import { player, WHO, type Who } from './m15-player';

/** the real path of the mission: with nothing under it a man on his feet stops at the edge, in a room with a floor he does not */
const real = new Set4(); drawPath(real);
const room = { id: 'sze', level: 15, yard: () => ({ solids: [...real.solids, ...planks], spawn: { x: 0.75, y: 0, z: 5.4 }, facing: Math.PI }) } as unknown as Bout;
type Fight = Awaited<ReturnType<typeof bout>>;
async function bout(seed: number, tries = 0) {
  const s = await open(room, seed), told: { e: SzeEvent['type']; t: number }[] = [], hand = new Hand(), look = { yaw: Math.PI, pitch: 0 }; let t = 0;
  const w = new SzeFight(s.fight, s.hero, { path: PATH, she: 0, tries, on: (e) => told.push({ e: e.type, t }) });
  return { ...s, w, told, hand, look, rng: new Rng(seed), get t() { return t; }, low: 0, step() { hand.now += M.tick; this.low = Math.min(this.low, s.hero.pos.y); s.fight.tick(hand, look); w.tick(hand.isHeld('grapple')); t += M.tick; }, count: (e: SzeEvent['type']) => told.filter((x) => x.e === e).length };
}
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
  it('lets go of him where he hangs: he falls from there, and holds on to nothing', { timeout: 40_000 }, async () => {
    const b = await bout(4); b.w.ends(); for (let i = 0; i < 60 * 12 && b.w.state === 'on'; i++) b.step(); expect(b.w.state).toBe('won'); expect(b.hero.st).toBe('hang');
    b.w.stop(); const y = b.hero.pos.y; for (let i = 0; i < 20; i++) { b.hand.now += M.tick; b.fight.tick(b.hand, b.look); } expect(b.hero.st).toBe('move'); expect(b.hero.pos.y).toBeLessThan(y);
  });
  it('beats whoever stands there, and does not end for one who always climbs back', { timeout: 80_000 }, async () => {
    expect((await played(1, WHO.idle)).w.state).toBe('lost'); expect((await played(2, WHO.climbs, 0, 150)).w.state).not.toBe('won');
  });
});
