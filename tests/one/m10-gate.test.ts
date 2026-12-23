// Zhen the third time (src/duel/zhen.ts, WAYS.wall, comes, last), each part by its one idea, on a bare floor; and the numbers of the lip and of the walk back.
import { describe, expect, it } from 'vitest';
import { STRETCH, WAYS, zhenOneHand, type DuelEvent, type OneHand } from '../../src/duel/zhen';
import { Hand } from '../../src/combat/bot';
import { M } from '../../src/metrics';
import { BACK, lowered, Walked } from '../../src/one/m10/under';
import { ring } from '../combat/ring';

type Part = 'wall' | 'comes' | 'last';
async function stands(part: Part, from: 'front' | 'left', each?: (her: OneHand) => void, secs = 6) {
  const r = await ring({ seed: 3 }), { fight, fighter } = r, log: DuelEvent[] = [], y = 50 + M.bodySkin, foe = fight.spawn('cleaver_boy', 10, { x: 0, y, z: 0 }, { own: zhenOneHand(WAYS[part], (e) => log.push(e)), facing: 0 }), her = foe.mind as OneHand; foe.wake();
  const at = from === 'front' ? { x: 0, y, z: 1.7 } : { x: 1.7, y, z: 0 }, hand = new Hand(); let hits = 0, turned = 0; fight.on((e) => { if (e.type === 'hit') { if (e.hit.blocked) turned++; else hits++; } });
  for (let i = 0; i < secs * 60 && her.phase !== 'over'; i++) { fighter.hp = fighter.maxHp; r.hero.teleport(at, Math.atan2(foe.pos.x - at.x, foe.pos.z - at.z)); each?.(her); if (i % 40 === 10) hand.tap('attack'); fight.tick(hand, { yaw: Math.atan2(at.x - foe.pos.x, at.z - foe.pos.z), pitch: 0 }); }
  return { her, log, hits, turned };
}
describe('Zhen at the gate', () => {
  it('is a wall from the front, and to whoever walks round her in her sight', async () => { for (const from of ['front', 'left'] as const) { const d = await stands('wall', from); expect(d.turned, from).toBeGreaterThan(1); expect(d.hits, from).toBe(0); } });
  it('is reached on her left by whoever comes out from behind something', async () => { const d = await stands('wall', 'left', (her) => { her.veiled = () => true; }); expect(d.hits).toBe(WAYS.wall.takes); expect(d.her.phase).toBe('over'); });
  it('opens for a moment after the second long thrust, and not after the first', async () => {
    const r = await ring({ seed: 5 }), { fight, fighter } = r, log: string[] = [], y = 50 + M.bodySkin, foe = fight.spawn('cleaver_boy', 10, { x: 0, y, z: 0 }, { own: zhenOneHand(WAYS.comes, (e) => log.push(e.type === 'lifts' ? e.stroke : e.type)), facing: 0 }), her = foe.mind as OneHand, hand = new Hand(); foe.wake(); let open = 0;
    for (let i = 0; i < 40 * 60 && !log.includes('pulls'); i++) { fighter.hp = fighter.maxHp; r.hero.teleport({ x: foe.pos.x + Math.sin(foe.facing) * 3.6, y, z: foe.pos.z + Math.cos(foe.facing) * 3.6 }, foe.facing + Math.PI); fight.tick(hand, { yaw: 0, pitch: 0 }); if (her.guard.held) open++; }
    expect(open).toBeLessThan(3); const i = log.indexOf('pulls'); expect(i).toBeGreaterThan(1); expect(log.slice(i - 2, i)).toEqual(['long', 'long']); expect(her.guard.covers(0, 0)).toBe(false); for (let k = 0; k < (STRETCH + 0.1) * 60; k++) fight.tick(hand, { yaw: 0, pitch: 0 }); expect(her.guard.held).toBe(false);
  });
  it('never stands still before somebody who answers every blow, and thrusts twice again and again', async () => {
    const { fight, hero, fighter } = await ring({ seed: 1 }), hand = new Hand(), look = { yaw: 0, pitch: 0 }, y = 50 + M.bodySkin, blows: { id: string; t: number }[] = []; let pulls = 0, side = 0, pressed: object | null = null;
    const foe = fight.spawn('cleaver_boy', 10, { x: 0, y, z: 0 }, { own: zhenOneHand(WAYS.comes, (e) => { if (e.type === 'lifts') blows.push({ id: e.stroke, t: fight.time }); if (e.type === 'pulls') pulls++; }), facing: 0 }); foe.wake(); hero.teleport({ x: 0, y, z: 2.4 }, Math.PI);
    for (let i = 0; i < 40 * 60; i++) { const h = hero.pos, a = foe.act; fighter.hp = fighter.maxHp; look.yaw = Math.atan2(h.x - foe.pos.x, h.z - foe.pos.z); if ((side -= M.tick) <= 0) hand.move.x = 0; if (a && !a.tell.struck && pressed !== a.tell && a.tell.strikeAt - fight.time <= 0.17) { pressed = a.tell; if (a.a.id === 'long') { hand.move.x = 1; side = 0.25; hand.tap('dodge'); } else hand.tap('parry'); } hand.now += M.tick; fight.tick(hand, look); }
    expect(pulls).toBeGreaterThan(2); expect(Math.max(...blows.slice(1).map((b, i) => b.t - blows[i].t))).toBeLessThan(6);
  });
  it('in the last part nothing counts but what goes through her guard', async () => { const d = await stands('last', 'left', (her) => { her.veiled = () => true; }); expect(d.hits).toBe(0); const e = await stands('last', 'front', (her) => her.broken()); expect(e.hits).toBe(1); expect(e.her.phase).toBe('over'); });
});
describe('the lip and the way under', () => {
  it('lowers his sword with every press, until its point is on the floor', () => { expect(lowered(0)).toBe(0); expect(lowered(1)).toBeGreaterThan(0.2); expect(lowered(3)).toBe(1); expect(lowered(9)).toBe(1); });
  it('takes him back to the line by itself, and sooner if he presses', () => { const go = (press: boolean): number => { const w = new Walked(); for (let i = 0; i < 60 * 60; i++) { w.tick(1 / 60, press && i % 30 === 0); if (w.asks(1)) return w.t; } return 99; }; expect(go(false)).toBeLessThan(9.5); expect(go(true)).toBeLessThan(go(false)); });
  it('asks for the slide only once the leaf hangs low', () => { const w = new Walked(); w.z = BACK.line; expect(w.asks(3)).toBe(false); expect(w.asks(BACK.slide - 0.1)).toBe(true); });
});
