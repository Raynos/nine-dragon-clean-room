// B07. Observe the events that become words over a hit. No forced damage or stage changes.
import { expect, it } from 'vitest';
import type { Weak } from '../../src/combat/events';
import { STAGES, zhenBoth, type BothHands } from '../../src/duel/both';
import { M } from '../../src/metrics';
import { duelPrompt } from '../../src/one/m20/duel';
import { ring } from '../combat/ring';
import { BothBot } from '../duel/both-bot';
import { fights, near, RED } from '../one/kang-stair';

it('Kang explains the bar at the first denial, then teaches the stationary block on the stair', async () => {
  const denied: (Weak | undefined)[] = [], prompts = new Set<string>();
  let listening = false;
  const r = await fights((s) => {
    near(s, 2);
    if (s.d < 2.6 && s.n % 60 === 0) s.hand.tap('attack');
  }, { cap: 12, door: RED, each(k, prompt) {
    if (!listening) {
      listening = true;
      k.f.fight.on(e => { if (e.type === 'hit' && e.hit.blocked && e.hit.foe === k.f) denied.push(e.hit.weak); });
    }
    if (prompt && denied.length >= 2) prompts.add(prompt);
  } });
  expect(denied.length).toBeGreaterThanOrEqual(2);
  expect(denied[0]?.word).toMatch(/heel|bar|planted/i);
  expect(denied[0]?.line).toMatch(/still/i);
  expect([...prompts].join(' ')).toMatch(/block.*heel/i);
  expect(r.heel).toBe(0);
  expect(r.is).not.toBe('done');
});

it.each(['gap', 'pairs', 'runs', 'hers'] as const)('each closed guard explains the denial in %s without giving away the next move', async id => {
  const { fight, fighter } = await ring({ seed: 1 });
  const foe = fight.spawn('cleaver_boy', fighter.level, { x: 0, y: 50 + M.bodySkin, z: -4 }, { own: zhenBoth(id), facing: 0 });
  const her = foe.mind as unknown as BothHands;
  foe.hp = foe.maxHp * STAGES[id].from;
  foe.wake();
  const bot = new BothBot(fight, foe, 'front', 1);
  const denied: (Weak | undefined)[] = [];
  fight.on(e => { if (e.type === 'hit' && e.hit.blocked && e.hit.foe === foe) denied.push(e.hit.weak); });
  for (let i = 0; i < 60 * 8 && !fighter.down && denied.length < 3; i++) {
    bot.think();
    fight.tick(bot.hand, bot.look);
    if (denied.length < 2) expect(duelPrompt(her)).toBeNull();
  }
  expect(denied.length).toBeGreaterThanOrEqual(2);
  expect(her.cuts).toBe(0);
  expect(duelPrompt(her)?.press).toBe('parry');
  if (id === 'gap') expect(duelPrompt(her)?.text).not.toMatch(/left|other|second/i);
  for (const reason of denied) {
    expect(reason?.word).toBeTruthy();
    expect(reason?.word).not.toBe('Blocked');
    expect(reason?.line).toMatch(/water|point|blade|guard|parry|cross/i);
    expect(reason?.line).not.toMatch(/lever|switch|end(ing)?\b|turn your back|hold out|sash/i);
    if (id === 'gap' && !her.landed && !her.stops) expect(reason?.line).not.toMatch(/other|left (blade|hand)|two blades/i);
  }
});

it.each(['gap', 'pairs', 'runs', 'hers'] as const)('the %s hint changes with her real openings and stops once a counter lands', async id => {
  const { fight, fighter } = await ring({ seed: 1 });
  const foe = fight.spawn('cleaver_boy', fighter.level, { x: 0, y: 50 + M.bodySkin, z: -4 }, { own: zhenBoth(id), facing: 0 });
  const her = foe.mind as unknown as BothHands;
  foe.hp = foe.maxHp * STAGES[id].from;
  foe.wake();
  const front = new BothBot(fight, foe, 'front', 1), watches = new BothBot(fight, foe, 'water', 1, front.hand);
  const actions = new Set<string>();
  for (let i = 0; i < 60 * 40 && !fighter.down && !her.cuts; i++) {
    const bot = her.denied < 2 ? front : watches;
    bot.think();
    fight.tick(bot.hand, bot.look);
    const p = duelPrompt(her);
    if (p) actions.add(p.press);
    if (p?.press === 'attack') expect(her.open).toBe(true);
    if (her.denied >= 2 && her.going?.shape === 'cross') expect(p?.press).toBe('dodge');
    if (id === 'gap' && !her.landed && !her.stops) expect(p?.text ?? '').not.toMatch(/left|other|second/i);
  }
  expect(actions.has('parry')).toBe(true);
  if (id === 'runs') expect(actions.has('dodge')).toBe(true);
  expect(actions.has('attack')).toBe(true);
  expect(her.cuts).toBeGreaterThan(0);
  expect(duelPrompt(her)).toBeNull();
});
