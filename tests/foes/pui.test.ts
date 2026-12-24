// Pui's fire watch: four people, one line (src/foes/bosses/pui.ts). No renderer: a floor, their ground, and them.
import { describe, expect, it } from 'vitest';
import { CARELESS, ORDINARY, type Skill } from '../../src/combat/bot';
import { BLOWS, off, PUI, puiIn, type Ground, type PuiEvent } from '../../src/foes/bosses/pui';
import { PAGED, byKeys, type Keys } from './by-keys';
import { yard } from './yard';

const Y = 50, L = 4, at = (x: number, z: number) => ({ x, y: Y, z });
/** as it lies in the market, the watch in the south and he in the north */
const GROUND: Ground = { mid: at(0, 0), half: [6, 4.3], hose: [at(0.5, -2.2), at(-1.4, -0.6), at(-3.2, 0.6), at(-4.8, 3)], canvas: { at: at(3.6, 1.2), rope: at(5.6, 1.6) }, stove: at(5, -3.4) };
async function market(o: { seed?: number; tries?: number; half?: boolean; roof?: boolean } = {}) {
  const r = await yard({ level: L, seed: o.seed ?? 7, at: at(0, -4) }), said: (PuiEvent & { t: number })[] = [], { foe, watch } = puiIn(r.fight, L, at(0, 1), Math.PI, { ground: GROUND, tries: o.tries, half: o.half, roof: o.roof, on: (e) => said.push({ ...e, t: r.fight.time }) }); foe.wake();
  const hit = (much = 40): number => foe.hit({ amount: much, poise: 1, knock: 0, heavy: false, dx: 0, dz: 1 }).amount;
  return { r, foe, watch, said, hit, whole: (): void => { r.fighter.hp = r.fighter.maxHp; }, of: <T extends PuiEvent['type']>(type: T) => said.filter((e) => e.type === type) as (Extract<PuiEvent, { type: T }> & { t: number })[] };
}
async function fights(skill: Skill | Keys, seed: number, tries = 0, o: { roof?: boolean; half?: boolean } = {}) {
  const y = await market({ seed, tries, ...o }), { r, foe, watch } = y, t0 = r.fight.time, keys = 'miss' in skill ? byKeys(r, foe, skill, seed) : null; if ('heed' in skill) r.play(skill, seed, { ranged: false, hook: false, heavy: true });
  const by: Record<string, number> = {}; r.fight.on((e) => { if (e.type === 'hurt') by[e.tell.attack.id] = Math.round((by[e.tell.attack.id] ?? 0) + e.amount); if (e.type === 'scathed') by[e.what] = Math.round((by[e.what] ?? 0) + e.amount); });
  keys?.(); let far = 0; r.run(240, () => { keys?.(); far = Math.max(far, Math.abs(foe.pos.x) - 6, Math.abs(foe.pos.z) - 4.3); return foe.yielded || r.fighter.down; });
  return { won: foe.yielded, t: Math.round(r.fight.time - t0), hp: Math.round((100 * r.fighter.hp) / r.fighter.maxHp), part: watch.part, caught: y.of('caught').length, changes: y.of('change').length, far, by };
}
type Went = Awaited<ReturnType<typeof fights>>;
const says = (x: Went): string => `${x.won ? 'won' : `lost in ${x.part}`} ${x.t}s hp ${x.hp} caught ${x.caught} of ${x.changes} by ${JSON.stringify(x.by)}`;

describe("Pui's fire watch", () => {
  it('taps twice before the one in front is relieved, and only the one who leaves can really be hurt', async () => {
    const y = await market(), { r, watch, hit } = y; r.run(12, () => { y.whole(); return watch.state === 'taps'; }); expect(watch.lead).toBe('pui'); const front = hit();
    r.run(4, () => { y.whole(); return watch.state === 'change'; }); expect(y.of('tap').map((e) => e.n)).toEqual([1, 2]); expect(hit()).toBeGreaterThan(front * 5); expect(y.of('caught').map((e) => e.who)).toEqual(['pui']);
    r.run(3, () => { y.whole(); return watch.state === 'serves'; }); expect(watch.lead).toBe('chung'); expect(watch.line.map((p) => p.who).sort()).toEqual(['hoi', 'pui', 'wai']); expect(hit()).toBeLessThan(front * 1.5);
  });
  it('has all four in front one after the other, each with a thing of his own', async () => {
    const y = await market(), seen = new Set<string>(); y.r.run(45, () => { y.whole(); const p = y.r.hero.pos, f = y.foe.pos; y.r.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); /* (thrown off their ground he would be left alone) */ if (Math.hypot(p.x, p.z) > 3.5) y.r.hero.teleport(at(0, -2)); if (y.foe.act) seen.add(y.foe.act.a.id); return false; }); expect([...seen].sort()).toEqual(Object.values(BLOWS).map((a) => a.id).sort());
    expect(new Set(y.of('change').map((e) => e.comes)).size).toBe(4);
  });
  const second = async (o = {}) => { const y = await market(o); y.r.run(1); y.watch.state = 'change'; y.hit(y.foe.maxHp); y.whole(); expect(y.watch.part).toBe(2); return y; };
  it('the hose: it finds whoever stands still, has nothing for whoever stands on it, and too much when he gets off', async () => {
    const y = await second(), { r, watch } = y; r.run(14, () => { y.whole(); r.hero.teleport(at(-1, 3.6)); return y.of('jet').length > 0 && watch.jet.does === 'rests'; }); expect(watch.jet.found).toBe(true); expect(watch.water).toBeCloseTo(PUI.canvas.jet);
    const n = y.of('jet').length; r.hero.teleport({ ...GROUND.hose[1]! }); expect(off(r.hero.pos, GROUND.hose)).toBeLessThan(0.1); r.run(8, () => { y.whole(); r.hero.teleport({ ...GROUND.hose[1]! }); return false; }); expect(y.of('jet').length).toBe(n); expect(watch.swell).toBe(1);
    r.hero.teleport(at(1, 3)); r.run(0.5, () => y.of('burst').length > 0); expect(y.of('burst').length).toBe(1); expect(watch.open).toBeGreaterThan(2); expect(watch.water).toBe(1);
  });
  it('full canvas can be cut, and soaks them if they stand under it', async () => {
    const y = await second(), { r, watch } = y; watch.water = 1; r.hero.teleport({ ...GROUND.canvas.rope }); expect(watch.offer()).toBe('canvas'); r.run(5, () => { y.whole(); r.hero.teleport({ ...GROUND.canvas.rope }); watch.jet.t = 3; return Math.hypot(y.foe.pos.x - 3.6, y.foe.pos.z - 1.2) < PUI.canvas.round - 0.3; });
    watch.does('canvas'); expect(y.of('soaks').length).toBe(1); expect(watch.open).toBeGreaterThan(3); expect(watch.offer()).toBeNull(); expect(y.hit()).toBeGreaterThan(40);
  });
  it('a stove goes over, all four turn their backs, and both ways out end it', async () => {
    for (const how of ['hit', 'hose'] as const) {
      const y = await second(), { r, watch } = y; watch.open = 1; y.hit(y.foe.maxHp); expect(watch.part).toBe(3); r.run(4, () => false); expect(y.foe.act).toBeNull(); expect(Math.hypot(y.foe.pos.x - GROUND.stove.x, y.foe.pos.z - GROUND.stove.z)).toBeLessThan(1.8); expect(r.fighter.hp).toBe(r.fighter.maxHp); expect(y.foe.yielded).toBe(false);
      if (how === 'hit') y.hit(y.foe.maxHp); else { r.hero.teleport({ ...watch.nozzle, x: watch.nozzle.x + 1 }); expect(watch.offer()).toBe('hose'); watch.does('hose'); }
      expect(y.foe.yielded).toBe(true); expect(y.of('beaten').map((e) => e.how)).toEqual([how]);
    }
  });
  it('with a ladder man of their own Hoi is in the line, and without him he is up on the canvas', async () => {
    for (const roof of [false, true]) { const y = await second({ roof }); y.r.run(40, () => { y.whole(); y.watch.jet.t = 3; return false; }); expect(y.of('change').some((e) => e.t > 2 && e.comes === 'hoi')).toBe(!roof); }
  });
  it('is fought to the end by everybody, on its own ground', { timeout: 170_000 }, async () => {
    const out: Record<string, Went[]> = {};
    for (const [who, skill] of [['ordinary', ORDINARY], ['careless', CARELESS]] as const) { const all: Went[] = (out[who] = []); for (let s = 1; s <= 4; s++) all.push(await fights(skill, s, 0, { roof: true })); }
    if (process.env.SAY) for (const [who, all] of Object.entries(out)) for (const x of all) console.log('PUI', who, says(x));
    expect(out.ordinary!.filter((x) => x.won).length).toBeGreaterThanOrEqual(2); for (const x of Object.values(out).flat()) { expect(x.t).toBeLessThan(200); expect(x.far).toBeLessThan(1.2); }
  });
  // (his market is where a new player begins)
  it('is beaten within three tries by a slow hand that misses one sign in three', { timeout: 170_000 }, async () => {
    const goes: Went[][] = []; for (let go = 1; go <= 8; go++) { const all: Went[] = []; for (let tries = 0; tries < 3 && !all.at(-1)?.won; tries++) all.push(await fights(PAGED, 100 * go + tries, tries, { roof: true })); goes.push(all); }
    if (process.env.SAY) for (const all of goes) console.log('PUI slow hand', all.map(says).join(' | '));
    expect(goes.filter((all) => all.at(-1)!.won).length).toBeGreaterThanOrEqual(7);
  });
});
