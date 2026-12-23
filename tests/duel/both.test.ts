// Zhen, the last time (src/duel/both.ts): two swords, and one rule: the point that lifts first out of the water strikes first. Fought by bots with a player's buttons, on
// a bare floor. That it reads on a screen, this doesn't say.
import { describe, expect, it } from 'vitest';
import { BOTH, STAGES, zhenBoth, type BothEvent, type BothHands, type StageId } from '../../src/duel/both';
import { M } from '../../src/metrics';
import { Moves } from '../../src/moves/moves';
import { ring } from '../combat/ring';
import { BothBot, type Plays } from './both-bot';

const KNOWS = ['stop', 'listen', 'slide', 'wrap', 'false-cut', 'break', 'change', 'drop', 'draw'], ALL = Object.keys(STAGES) as StageId[];
async function duel(id: StageId, how: Plays, seed: number, secs = 160) {
  const { fight, fighter } = await ring({ seed }); fight.moves = new Moves(fight, { does: (x) => KNOWS.includes(x) }); const log: (BothEvent & { t: number })[] = [], struck: { id: string; t: number }[] = [], hurt: string[] = [], out = { log, struck, hurt, secs: 0, over: false, down: false, hp: 1, hers: 1 };
  const foe = fight.spawn('cleaver_boy', fighter.level, { x: 0, y: 50 + M.bodySkin, z: -4 }, { own: zhenBoth(id, (e) => log.push({ ...e, t: fight.time })), facing: 0 }), her = foe.mind as unknown as BothHands; foe.hp = foe.maxHp * STAGES[id].from; foe.wake();
  const bot = new BothBot(fight, foe, how, seed), start = fight.time; let was: unknown = null; fight.on((e) => { if (e.type === 'hurt') hurt.push(e.tell.attack.id); });
  for (let i = 0; i < secs * 60 && her.phase !== 'over' && !fighter.down; i++) { bot.think(); fight.tick(bot.hand, bot.look); const a = foe.act?.tell; if (a && a !== was) { was = a; struck.push({ id: a.attack.id, t: a.strikeAt }); } }
  out.secs = fight.time - start; out.over = her.phase === 'over'; out.down = fighter.down; out.hp = fighter.hp / fighter.maxHp; out.hers = foe.hp / foe.maxHp; return out;
}
describe('the fifth fight', () => {
  it('is won stage by stage by whoever watches the water, and she never has less than a tenth', async () => {
    const took: string[] = []; for (const id of ALL) for (const how of ['water', 'person'] as const) for (const seed of how === 'person' ? [1, 2, 3] : [1]) { const d = await duel(id, how, seed, 120); took.push(`${id} ${how} ${d.secs.toFixed(0)} s ${d.over ? 'won' : d.down ? 'DOWN' : 'NOT OVER'}, he ${(d.hp * 100).toFixed(0)}, hurt ${d.hurt.join(' ')}`); if (d.over) expect(d.hers).toBeCloseTo(STAGES[id].to, 2); expect(d.hers).toBeGreaterThanOrEqual(0.099); }
    console.info(took.join('\n')); expect(took.filter((t) => t.includes('water') && !t.includes('won'))).toEqual([]); expect(took.filter((t) => t.includes('NOT OVER'))).toEqual([]); expect(took.filter((t) => t.includes('won')).length).toBeGreaterThanOrEqual(11);
  }, 110_000);
  it('is not won by cutting at her, and whoever turns only the first blow is cut by the second', async () => {
    const seen: string[] = []; for (const id of ['pairs', 'runs', 'hers'] as const) for (const how of ['front', 'once'] as const) { const d = await duel(id, how, 1, 90); if (how === 'once') { expect(d.hurt, id).toContain('shins'); continue; } seen.push(`${id} ${how} ${d.secs.toFixed(0)} s ${d.over ? 'WON' : 'lost'} hurt ${d.hurt.length}`); } console.info(seen.join('\n')); expect(seen.filter((t) => t.includes('WON'))).toEqual([]);
  }, 110_000);
  it('keeps its one rule: the point that lifts first strikes first, and the second lands just so long after it', async () => {
    for (const id of ['pairs', 'runs', 'hers'] as const) { const d = await duel(id, 'water', 3, 60), lifts = d.log.filter((e) => e.type === 'lifts'), { leads, gap } = STAGES[id]; expect(lifts.filter((e) => e.first && e.shape !== 'cross').every((e) => e.side === leads)).toBe(true); let pairs = 0; d.struck.forEach((s, i) => { const next = d.struck[i + 1]; if ((s.id === 'down' || s.id === 'thrust') && next) { pairs++; expect(next.id).toBe(s.id === 'down' ? 'shins' : 'sweep'); expect(next.t - s.t).toBeCloseTo(gap, 1); } }); expect(pairs, id).toBeGreaterThan(2); }
  }, 60_000);
  it('the gap: whoever goes left meets the other sword, it cannot kill him, and she waits until he stands', async () => {
    const d = await duel('gap', 'water', 1), first = d.log.find((e) => e.type === 'lifts' && e.side === 'left')!; expect(first).toBeDefined(); expect(d.struck.find((s) => s.id === 'other')!.t - first.t).toBeCloseTo(BOTH.left, 1); expect(d.log.filter((e) => e.type === 'stopped').length).toBeGreaterThan(0);
    const e = await duel('gap', 'front', 1, 60), lands = e.log.filter((x) => x.type === 'lands'); expect(lands.length, 'he never goes left, and it comes anyway').toBeGreaterThan(0); expect(e.over).toBe(false);
  }, 60_000);
});
