// Captain Yip's fight (src/one/m12/yip.ts), played by hands that see late and miss things, and by hands that only know one button.
import { describe, expect, it } from 'vitest';
import { Hand } from '../../src/combat/bot';
import { Rng } from '../../src/core/rng';
import { open, type Bout } from '../../src/kit/bout';
import { block } from '../../src/kit/grey';
import { M } from '../../src/metrics';
import { WALK } from '../../src/districts/first-station-wheels/where';
import { YIP, YipFight, type YipEvent } from '../../src/one/m12/yip';
import { PAGED, byKeys } from '../foes/by-keys';
import type { Ring } from '../combat/ring';
import { player, WHO, type Who } from './m12-player';

const { hx, near, far } = WALK, yard = { id: 'yip', level: 12, yard: () => ({ solids: [block(-hx - 0.5, hx + 0.5, -1, 0, far - 1, near + 1, 'floor'), block(-hx - 0.4, -hx, 0, 3, far - 1, near + 1), block(hx, hx + 0.4, 0, 3, far - 1, near + 1), block(-hx, hx, 0, 3, far - 0.5, far), block(-hx, hx, 0, 3, near, near + 0.5)], spawn: { x: 0, y: 0, z: near - 2 }, facing: Math.PI }) } as unknown as Bout;
type Fight = Awaited<ReturnType<typeof bout>>;
async function bout(seed: number, tries = 0) {
  const s = await open(yard, seed), told: YipEvent[] = [], by: Record<string, number> = {}, hand = new Hand(), look = { yaw: 0, pitch: 0 }; let t = 0;
  const w = new YipFight(s.fight, { at: WALK.at, doors: WALK.doors, gaps: WALK.gaps, tries, on: (e) => told.push(e) });
  s.fight.on((e) => { if (e.type === 'hurt') by[e.tell.attack.id] = (by[e.tell.attack.id] ?? 0) + e.amount; if (e.type === 'scathed') by[e.what] = (by[e.what] ?? 0) + e.amount; });
  return { ...s, w, told, by, hand, look, rng: new Rng(seed), get t() { return t; }, step() { hand.now += M.tick; s.fight.tick(hand, look); w.tick(); t += M.tick; }, count: (e: YipEvent['type']) => told.filter((x) => x.type === e).length };
}
const played = async (seed: number, o: Who, tries = 0, secs = 240) => { const b = await bout(seed, tries), think = player(b, o); while (b.w.state === 'on' && b.t < secs) { think(); b.step(); } return b; };
/** The slow hand as it is on the page. The lean it knows by her pushing: as late as any sign, and it misses as many */
async function slowly(seed: number, tries = 0, secs = 170): Promise<Fight> {
  const b = await bout(seed, tries), rng = new Rng(`lean ${seed}`), think = byKeys(b as unknown as Ring, b.w.foe, PAGED, seed); let since = -1, does = false;
  while (b.w.state === 'on' && !b.fight.fighter.down && b.t < secs) { if (b.w.leans) { if (since < 0) { since = b.t; does = !rng.chance(PAGED.miss); } b.hand.move.x = 0; b.hand.move.y = does && b.t - since > PAGED.react + (PAGED.lag ?? 0) ? -1 : 0; } else { since = -1; think(); } b.step(); } return b;
}
async function table(who: keyof typeof WHO, many: number) {
  const all = [];
  for (let s = 1; s <= many; s++) { const t: number[] = []; let won = false, n = 0, b!: Fight; for (; n < 3 && !won; n++) { b = await played(s * 10 + n, WHO[who], n); won = b.w.state === 'won'; t.push(Math.round(b.t)); } all.push({ won, n, t, hp: Math.round((100 * Math.max(0, b.fight.fighter.hp)) / b.fight.fighter.maxHp), stage: b.w.stage, rode: b.w.rode, turned: b.w.turned, by: b.by, max: b.fight.fighter.maxHp }); }
  console.log(`YIP ${who}: won 1st ${all.filter((a) => a.won && a.n === 1).length}, 2nd ${all.filter((a) => a.won && a.n === 2).length}, 3rd ${all.filter((a) => a.won && a.n === 3).length}, never ${all.filter((a) => !a.won).length}\n` + all.map((a) => JSON.stringify(a)).join('\n')); return all;
}
const share = (a: { won: boolean; n: number }[], by: number): number => a.filter((x) => x.won && x.n <= by).length / a.length;
describe('Captain Yip', () => {
  it('falls to whoever knows the Turn, and to somebody new and somebody clumsy within three tries', async () => {
    const knows = await table('knows', 4), fresh = await table('new', 6), clumsy = await table('clumsy', 6);
    expect(share(knows, 1)).toBeGreaterThanOrEqual(0.75); expect(share(fresh, 3)).toBeGreaterThanOrEqual(0.8); expect(share(clumsy, 3)).toBeGreaterThanOrEqual(0.6);
  }, 240_000);
  it('is beaten by a slow hand that misses one sign in three, and lets him win sooner after each go he lost', async () => {
    const goes: Fight[][] = []; for (let go = 1; go <= Number(process.env.GOES ?? 8); go++) { const all: Fight[] = []; for (let n = 0; n < 3 && all.at(-1)?.w.state !== 'won'; n++) all.push(await slowly(go * 100 + n, n)); goes.push(all); }
    if (process.env.SAY) { for (const all of goes) console.log('YIP slow', all.map((b) => `${b.w.state} in ${b.w.stage} ${b.t.toFixed(0)}s hp ${Math.round(100 * Math.max(0, b.fight.fighter.hp) / b.fight.fighter.maxHp)} turned ${b.w.turned} rode ${b.w.rode} by ${JSON.stringify(Object.fromEntries(Object.entries(b.by).map(([k, v]) => [k, Math.round(v)])))} of ${Math.round(b.fight.fighter.maxHp)}`).join(' | ')); for (const n of [0, 1, 2]) { const at = goes.map((all) => all[n]).filter((b) => !!b); console.log(`YIP slow, try ${n + 1}: ${at.filter((b) => b!.w.state === 'won').length} of ${at.length}`); } }
    expect(goes.filter((all) => all.at(-1)!.w.state === 'won').length / goes.length).toBeGreaterThanOrEqual(0.85);
    // (counted over 24 of each: 9 at the first try, 16 at the second, 23 at the third; before her breath went on while he stumbles 2, 2 and 2, and one without an end)
    expect(goes.flat().filter((b) => b.w.state === 'on')).toHaveLength(0); expect(goes.filter((all) => all[0]!.w.state === 'won').length).toBeGreaterThanOrEqual(1);
  }, 110_000);
  it.each(['attack', 'heavy', 'parry'] as const)('does not fall to %s alone', async (only) => { const b = await played(2, { ...WHO.knows, only }, 0, 90); expect(b.w.state).not.toBe('won'); }, 60_000);
  it('sends him past her on his own heavy blow, shows it before, and lets him off twice', async () => {
    const b = await bout(1); const f = b.w.foe.pos; while (b.w.rode < 3 && b.t < 40) { const p = b.hero.pos, d = Math.hypot(p.x - f.x, p.z - f.z); b.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); b.hand.move.y = d > 2 ? 1 : 0; if (d < 2.6 && b.w.mind.rides && !b.w.foe.act && b.w.riding <= 0) b.hand.tap('heavy'); b.step(); }
    const at = (e: YipEvent['type']): number => b.told.findIndex((x) => x.type === e); expect(b.w.rode).toBe(3); expect(at('gives')).toBeGreaterThanOrEqual(0); expect(at('gives')).toBeLessThan(at('rides')); expect(b.count('falls')).toBe(1);
  }, 60_000);
  it('never sends him off the walkway, from ten places along it and whichever way he strikes', async () => {
    const b = await bout(4); for (let i = 0; i < 40; i++) { const z = WALK.far + 2 + ((i % 10) / 9) * (near - far - 4), a = (i * Math.PI) / 4 + 0.2, x = ((i % 3) - 1) * (hx - 0.7); Object.assign(b.w.foe.pos, { x, y: 0, z }); b.hero.teleport({ x: Math.max(-hx + 0.5, Math.min(hx - 0.5, x + Math.sin(a) * 1.4)), y: 0.05, z: z + Math.cos(a) * 1.4 }); b.fight.fighter.hp = b.fight.fighter.maxHp; b.step(); b.w.rides({ dx: -Math.sin(a), dz: -Math.cos(a) } as never); for (let k = 0; k < 70; k++) { b.step(); expect(Math.abs(b.hero.pos.x)).toBeLessThan(hx); expect(b.hero.pos.y).toBeGreaterThan(-0.2); expect(b.hero.pos.z).toBeGreaterThan(far); expect(b.hero.pos.z).toBeLessThan(near); } }
  }, 60_000);
  it('drags her thrust wide for the child, once', async () => { const b = await played(3, WHO.knows); expect(b.count('child')).toBe(1); expect(b.count('ball')).toBe(1); expect(b.count('kick')).toBe(1); expect(b.w.turned).toBe(YIP.turns); }, 60_000);
  // (the sign lights 0.42 s before the blow, mmo/hud/target.ts; he presses 0.25 s after it)
  it.each([['thrust', 1], ['shaft', 1], ['long', 3]] as const)('is answered by what the sign says, pressed late: %s', async (id, stage) => {
    const b = await bout(5), f = b.w.foe; b.w.stage = stage; Object.assign(b.w, { kicked: true, child: true }); let pressed = false, asked = false, tell: { strikeAt: number } | null = null; const met: string[] = []; b.fight.on((e) => { if (e.type === 'parry' && e.near) met.push(e.tell.attack.id); });
    for (let i = 0; i < 1200 && !met.length; i++) {
      const act = f.act; b.look.yaw = Math.atan2(b.hero.pos.x - f.pos.x, b.hero.pos.z - f.pos.z); if (!act && !tell) { const d = id === 'shaft' ? 1.4 : 3; b.hero.teleport({ x: f.pos.x, y: 0.05, z: f.pos.z + d }); if (!asked && b.t > 0.5) asked = true; }
      if (act && act.a.id === id) { tell = act.tell; if (!pressed && act.tell.strikeAt - b.fight.time <= 0.17) { pressed = true; expect(act.a.does).toBe('parry'); b.hand.tap('parry'); } } else if (act && act.a.id !== id) { tell = null; } b.step(); if (tell && b.fight.time > tell.strikeAt + 0.2) break;
    }
    expect(pressed).toBe(true); expect(met).toEqual([id]); expect(b.by[id]).toBeUndefined();
  }, 60_000);
  it('says so when an arm of a wheel comes through where he stands, and a late dodge gets him away from it', async () => {
    for (const g of WALK.gaps) for (const side of [-0.5, 0, 0.5]) {
      const b = await bout(6), w = b.w.wheels[WALK.gaps.indexOf(g)]; b.w.mind.acts = { stance: 'points' }; b.w.foe.pos.z = g.at.z + (g.at.z > 0 ? -6 : 6); let lit = -1, dodged = false; for (let i = 0; i < 300 && !(w.state === 'off' && w.next > 1.5); i++) { b.hero.teleport({ x: 0, y: 0.05, z: g.at.z + 3 }); b.step(); } b.hero.teleport({ x: 0, y: 0.05, z: g.at.z + side });
      for (let i = 0; i < 500 && !(lit >= 0 && b.t > lit + 1.5); i++) { b.look.yaw = Math.atan2(b.hero.pos.x - b.w.foe.pos.x, b.hero.pos.z - b.w.foe.pos.z); if (lit < 0 && b.w.offer?.text === 'Dodge') { lit = b.t; expect(b.w.arm).toBe(w); } if (lit >= 0 && !dodged && b.t >= lit + 0.25) { dodged = true; b.hand.tap('dodge'); } b.step(); }
      expect(dodged, `gap ${g.at.z}, ${side}`).toBe(true); expect(b.by.wheel, `gap ${g.at.z}, ${side}`).toBeUndefined(); expect(b.w.cleared).toBe(1); b.w.stop();
    }
  }, 60_000);
  it('lets the child come in when her health is down to a third, also for whoever stands right before her', async () => {
    const b = await bout(7), third = Math.ceil(b.w.foe.maxHp / 3); for (const part of [2 / 3, 1 / 3]) { b.w.foe.hp = Math.ceil(b.w.foe.maxHp * part); b.step(); } expect(b.w.stage).toBe(2); expect(b.w.foe.hp).toBe(third); const t0 = b.t;
    // (the thumb on the page: near her, and a cut every 0.44 s, whatever comes)
    let cut = 0; while (!b.w.child && b.t < t0 + 30) { const p = b.hero.pos, f = b.w.foe.pos; b.look.yaw = Math.atan2(p.x - f.x, p.z - f.z); b.hand.move.y = Math.hypot(p.x - f.x, p.z - f.z) > 1.2 ? 1 : 0; b.fight.fighter.hp = b.fight.fighter.maxHp; if ((cut += M.tick) > 0.44) { cut = 0; b.hand.tap('attack'); } b.step(); }
    expect(b.w.child).toBe(true); expect(b.t - t0).toBeLessThan(6);
  }, 60_000);
  it('leaves nothing of itself behind', async () => { const b = await bout(1), was = b.fight.moves; expect(was).not.toBeNull(); b.w.stop(); expect(b.fight.moves).toBeNull(); expect(b.fight.foes).toHaveLength(0); }, 60_000);
});
