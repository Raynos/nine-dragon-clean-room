import { expect, it } from 'vitest';
import { callBack } from '../../src/chapter/calls';
import { earnings, followWork } from '../../src/game/errands';
import { logSheet } from '../../src/game/screens';
import { wages } from '../../src/game/story';
import { walk } from './walk';

it('keeps story, side job, tracked contract and temporary pin legible together', async () => {
  const {game:g, put, tick, hand} = await walk('street and paper');
  const jobs = g.chapter!.contracts;
  put('dragon-gate-square:square-board');
  g.log.start('under-paint');
  g.log.track('under-paint');
  tick(4);
  expect(g.prompt?.text).toBe('Read the work board');
  hand.tap('interact');
  tick();
  expect(jobs.accept('square-recover')).toBe(true);
  expect(logSheet(g)).toContain('data-work="follow"');
  expect(followWork(g,true)).toBe(true);
  const sheet = logSheet(g);
  expect(sheet).toContain('data-quest="dead-drop"');
  expect(sheet).toContain('data-quest="under-paint"');
  expect(sheet).toContain('data-work="stop"');
  expect(sheet.indexOf('Recover the tool bag')).toBeLessThan(sheet.indexOf('The Names Under the Paint'));
  callBack(g,'square','radio');
  const detour = logSheet(g);
  expect(detour).toContain('data-work="clear"');
  expect(detour).toContain('Pigeon Roofs radio');
  expect(detour).toContain('Then resume Recover the tool bag');
  g.directions.follow(null);
  expect(g.directions.words).toBe('Recover the tool bag');
  expect(followWork(g,false)).toBe(true);
  expect(g.log.tracked()?.quest.id).toBe('under-paint');
  expect(logSheet(g)).toContain('data-work="follow"');
  jobs.abandon();
  expect(logSheet(g)).not.toContain('data-work=');
  expect(followWork(g,true)).toBe(false);
});

it('shows a minimum on old pages and the paid quest total with step grants counted once when known', async () => {
  const {game:g} = await walk('paid receipts');
  const m = g.log.get('dead-drop'), w = wages(m);
  expect(earnings(g,m)).toContain(`${w.xp}+ XP, ${w.coins} coins`);
  g.log.save.paidXp = { [m.id]: m.xp + 12 };
  expect(earnings(g,m)).toContain(`${w.xp + 12} XP, ${w.coins} coins`);
  const side = g.log.get('under-paint');
  expect(earnings(g,side)).not.toContain('+');
});
