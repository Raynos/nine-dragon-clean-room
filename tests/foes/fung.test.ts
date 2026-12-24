// Fung on her deck (src/foes/bosses/fung.ts): what she feels through the iron, the wind that shakes it, and the silence at the end. No renderer: a floor and her.
import { describe, expect, it } from 'vitest';
import { ORDINARY, type Skill } from '../../src/combat/bot';
import { FUNG, fungIn, type FungEvent } from '../../src/foes/bosses/fung';
import { PAGED, byKeys, type Keys } from './by-keys';
import { yard } from './yard';

const Y = 50, L = 20, at = (x: number, z: number) => ({ x, y: Y, z }), DECK = { x: 0, z: 0, hx: 4, hz: 10 };
async function deck(o: { seed?: number; tries?: number; stiff?: boolean; grips?: boolean } = {}) {
  const r = await yard({ level: L, seed: o.seed ?? 7, at: at(0, -5) }), said: (FungEvent & { t: number })[] = [], { foe, fung } = fungIn(r.fight, L, at(0, 0), Math.PI, { deck: DECK, wheel: at(3.4, 2), middle: at(0, 0), tries: o.tries, stiff: o.stiff, grips: o.grips, on: (e) => said.push({ ...e, t: r.fight.time }) }); foe.wake();
  const hit = (dx: number, dz: number, more: { much?: number; drop?: boolean } = {}): number => foe.hit({ amount: more.much ?? 40, poise: 1, knock: 0, heavy: false, dx, dz, drop: more.drop }).amount;
  return { r, foe, fung, said, hit, whole: (): void => { r.fighter.hp = r.fighter.maxHp; }, of: (type: FungEvent['type']) => said.filter((e) => e.type === type) };
}
async function fights(skill: Skill | Keys, seed: number, tries = 0) {
  const { r, foe, fung, of } = await deck({ seed, tries }), t0 = r.fight.time, keys = 'miss' in skill ? byKeys(r, foe, skill, seed) : null; if ('heed' in skill) r.play(skill, seed, { ranged: false, hook: false, heavy: true });
  const by: Record<string, number> = {}; r.fight.on((e) => { if (e.type === 'hurt') by[e.tell.attack.id] = Math.round((by[e.tell.attack.id] ?? 0) + e.amount); });
  let far = 0; r.run(240, () => { keys?.(); far = Math.max(far, Math.abs(foe.pos.x) - DECK.hx, Math.abs(foe.pos.z) - DECK.hz); return foe.yielded || r.fighter.down; });
  return { won: foe.yielded, t: Math.round(r.fight.time - t0), hp: Math.round((100 * r.fighter.hp) / r.fighter.maxHp), part: fung.part, left: Math.round((100 * foe.hp) / foe.maxHp), lost: of('lost').length, far, by };
}
type Went = Awaited<ReturnType<typeof fights>>;
const says = (x: Went): string => `${x.won ? 'won' : `lost in ${x.part}, ${x.left}% left`} ${x.t}s hp ${x.hp} lost him ${x.lost} by ${JSON.stringify(x.by)}`;

describe('Fung', () => {
  it('feels every step and turns to it; whoever stands still she loses, and a cut out of nowhere counts three times as much', async () => {
    const y = await deck(), { r, foe, fung } = y; fung.clock = 0; r.run(0.2); expect(fung.knows).toBe(true); const s = (): readonly [number, number] => [-Math.sin(foe.facing), -Math.cos(foe.facing)]; const met = y.hit(...s()); expect(met).toBeGreaterThan(0);
    r.hero.teleport(at(0, -6)); r.run(1.2, () => { y.whole(); return !fung.knows; }); expect(fung.knows).toBe(false); expect(y.of('lost').length).toBeGreaterThan(0); expect(y.hit(...s())).toBeGreaterThan(met * 3);
    r.run(1.5, () => { y.whole(); return !fung.knows; }); r.to(5, -6); r.run(3, () => { y.whole(); r.to(5, -6); return fung.knows; }); expect(fung.knows).toBe(true); r.to(r.hero.pos.x, r.hero.pos.z);
  });
  it('feels nothing while the wind shakes the deck, and it comes behind the shadow at every beat', async () => {
    const y = await deck(), { r, fung } = y; r.run(20, () => { y.whole(); return fung.shakes; }); fung.since = 9; r.run(0.4, () => { y.whole(); r.to(4, r.hero.pos.z); return false; }); expect(fung.knows).toBe(false);
    y.said.length = 0; r.run(FUNG.beats[0] * 4, () => { y.whole(); return false; }); expect(y.of('wind').length).toBe(4); for (const w of y.of('wind')) { const s = y.of('shadow').filter((q) => q.t < w.t).at(-1); if (s) expect(w.t - s.t).toBeCloseTo(FUNG.beats[0] * FUNG.wind[0], 1); }
  });
  it('heaves at the wheel, has the wind twice as strong after it, and slower where the brake house is beaten', async () => {
    for (const stiff of [false, true]) { const y = await deck({ stiff }), { r, foe, fung } = y; r.run(0.5); y.hit(0, 1, { much: foe.maxHp * 1.3 }); r.run(12, () => { y.whole(); return fung.part === 2; }); expect(y.of('heaves').length).toBe(1); expect(fung.part).toBe(2); expect(fung.beat).toBe(stiff ? FUNG.stiff : FUNG.beats[1]); let top = 0; r.run(4, () => { y.whole(); top = Math.max(top, fung.wind); return false; }); expect(top).toBeGreaterThan(FUNG.force[1] * 0.95); }
  });
  it('stands in the middle at the end, without a wind; one from the air stuns her, and the first time she laughs', async () => {
    const y = await deck(), { r, foe, fung } = y; r.run(0.5); fung.part = 2; fung.since = 9; y.hit(0, 1, { much: foe.maxHp * 0.55 }); r.run(8, () => { y.whole(); r.hero.teleport(at(0, 8)); return fung.part === 3 && Math.hypot(foe.pos.x, foe.pos.z) < 0.5; }); expect(fung.part).toBe(3); expect(fung.wind).toBe(0); expect(Math.hypot(foe.pos.x, foe.pos.z)).toBeLessThan(0.5);
    const much = y.hit(0, 1, { drop: true }); expect(much).toBeGreaterThan(70); expect(y.of('falls').length).toBe(1); expect(fung.winded).toBe(true); r.run(3, () => { y.whole(); r.hero.teleport(at(0, 8)); return false; }); y.hit(0, 1, { drop: true }); expect(y.of('falls').length).toBe(1);
  });
  it('is fought to the end, and by a slow hand within three tries', { timeout: 170_000 }, async () => {
    const plain: Went[] = []; for (let s = 1; s <= 4; s++) plain.push(await fights(ORDINARY, s)); const goes: Went[][] = []; for (let go = 1; go <= 8; go++) { const all: Went[] = []; for (let tries = 0; tries < 3 && !all.at(-1)?.won; tries++) all.push(await fights(PAGED, 100 * go + tries, tries)); goes.push(all); }
    if (process.env.SAY) { for (const x of plain) console.log('FUNG ordinary', says(x)); for (const all of goes) console.log('FUNG slow hand', all.map(says).join(' | ')); }
    for (const x of [...plain, ...goes.flat()]) { expect(x.t).toBeLessThan(230); /* (no rail here, and her claw reaches far) */ expect(x.far).toBeLessThan(2.8); } expect(goes.filter((all) => all.at(-1)!.won).length).toBeGreaterThanOrEqual(7);
  });
});
