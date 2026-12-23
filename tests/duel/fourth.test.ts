// Zhen, the fourth time (src/duel/zhen.ts, WAYS.softly, bottles, edge): on a landing outside a sleeping child's door. What he was taught works on her, she never
// thrusts towards a door, nothing rings, and she stands still when something booms. Fought by bots with a player's buttons, on a bare floor.
import { describe, expect, it } from 'vitest';
import { DuelBot, type Style } from '../../src/duel/bots';
import { WAYS, zhenOneHand, type DuelEvent, type OneHand } from '../../src/duel/zhen';
import { M } from '../../src/metrics';
import { ring } from '../combat/ring';

const PARTS = ['softly', 'bottles', 'edge'] as const, SEEDS = [1, 2, 3];
async function duel(id: (typeof PARTS)[number], style: Style, seed: number, secs = 100, each?: (her: OneHand, t: number) => void) {
  const { fight, fighter } = await ring({ seed }), log: DuelEvent[] = [], strokes: { id: string; reach: number }[] = [], out = { log, strokes, clangs: 0, secs: 0, over: false, down: false };
  const foe = fight.spawn('cleaver_boy', 1, { x: 0, y: 50 + M.bodySkin, z: -4 }, { own: zhenOneHand(WAYS[id], (e) => log.push(e)), facing: 0 }), her = foe.mind as OneHand; foe.wake();
  const bot = new DuelBot(fight, foe, style, seed), start = fight.time; let was: object | null = null;
  fight.on((e) => { if (e.type === 'clang') out.clangs++; });
  for (let i = 0; i < secs * 60 && her.phase !== 'over' && !fighter.down; i++) { each?.(her, i / 60); bot.think(); fight.tick(bot.hand, bot.look); if (foe.act && foe.act !== was) strokes.push({ id: foe.act.a.id, reach: foe.act.a.reach }); was = foe.act; }
  out.secs = fight.time - start; out.over = her.phase === 'over'; out.down = fighter.down; return out;
}

describe('the fourth fight', () => {
  it('is won part by part by somebody who waits for her, without one ring of steel', async () => {
    const took: string[] = []; for (const id of PARTS) for (const seed of SEEDS) { const d = await duel(id, 'person', seed); took.push(`${id} ${d.secs.toFixed(0)}`); expect(d.over, `${id} ${seed}: ${d.secs.toFixed(0)} s, ${d.log.filter((e) => e.type === 'cut').length} cuts`).toBe(true); expect(d.clangs).toBe(0); } console.info('fourth', took.join(', '));
  }, 120_000);
  it('remembers the last two ways he got through, while the bottles stand: he needs all three', async () => {
    for (const style of ['person', 'left'] as const) for (const seed of SEEDS) { const d = await duel('bottles', style, seed), by = d.log.flatMap((e) => (e.type === 'cut' ? [e.by] : [])); console.info(style, seed, d.secs.toFixed(0), by.join(' ')); expect(new Set(by).size, `${style}: ${by.join(' ')}`).toBe(by.length); if (style === 'person') expect(by.length).toBe(3); }
  }, 120_000);
  it('can be won with a door behind him all the time: there she thinks of the door', async () => {
    for (const seed of SEEDS) { const d = await duel('bottles', 'person', seed, 100, (her) => { her.careful = () => true; }); expect(d.over, `${seed}: ${d.secs.toFixed(0)} s, ${d.log.filter((e) => e.type === 'cut').length} cuts`).toBe(true); }
  }, 120_000);
  it('has no long thrust in it while a door is close behind him, and shorter cuts', async () => {
    const free = await duel('edge', 'person', 1), door = await duel('edge', 'person', 1, 60, (her) => { her.careful = () => true; }), reach = (d: typeof free, id: string) => Math.max(...d.strokes.filter((s) => s.id === id).map((s) => s.reach));
    expect(free.strokes.some((s) => s.id === 'long')).toBe(true); expect(door.strokes.length).toBeGreaterThan(3); expect(door.strokes.some((s) => s.id === 'long')).toBe(false); expect(reach(door, 'across')).toBeLessThan(reach(free, 'across'));
  }, 60_000);
  it('leaves what she was about to do when something booms, and begins nothing while she listens', async () => {
    let until = -1; const begun: number[] = [], busy: boolean[] = []; let prev = false;
    await duel('softly', 'person', 2, 30, (her, t) => { const on = busy.length > 0 && t < until; if (t > 5 && until < 0) { her.listens(1); until = t + 1; busy.push(true); } else if (on && (her as unknown as { f: { act: unknown } }).f.act && !prev) begun.push(t); prev = !!(her as unknown as { f: { act: unknown } }).f.act; });
    expect(until).toBeGreaterThan(5); expect(begun).toEqual([]);
  }, 60_000);
});
