import { expect, it, vi } from 'vitest';
import { answered, callBack, calls, exchange, lead, queueCall, readCall, REPLIES, unreadCount } from '../../src/chapter/calls';
import { CONNECTION_FLAGS } from '../../src/chapter/connections';
import { read, write } from '../../src/game/save';
import { ORDER } from '../../src/ground/atlas';
import { words } from '../../src/quests/words';
import { walk } from './walk';

it('lets the player hear a neighbour, keeps the board free and returns to the original story after a radio detour', async () => {
  const {game:g, hero, tick} = await walk('local band');
  tick(20);
  const voice = vi.spyOn(g, 'recording');
  const story = g.log.tracked(), dest = g.target()!.at, coins = g.progress.save.coins;
  expect(calls(g)).toEqual(['square']);
  expect(unreadCount(g)).toBe(1);
  callBack(g,'station','board');
  expect(voice).not.toHaveBeenCalled();
  expect(g.directions.active).toBeNull();
  callBack(g,'square');
  expect(voice).toHaveBeenLastCalledWith(['radio.square-call']);
  expect(unreadCount(g)).toBe(0);
  expect(g.directions.active).toBeNull();
  callBack(g,'square','board');
  expect(g.directions.active?.site.kind).toBe('board');
  expect(g.chapter!.contracts.current).toBeFalsy();
  callBack(g,'square','radio');
  expect(voice).toHaveBeenLastCalledWith(['radio.square-call','radio.square-find','radio.square-tip']);
  expect(g.directions.active?.site.kind).toBe('radio');
  expect(g.chapter!.signals.saved).toHaveLength(0);
  expect(g.log.tracked()).toEqual(story);
  hero.teleport({...g.directions.active!.at,y:g.directions.active!.at.y+.1});
  tick(20);
  expect(g.directions.active).toBeNull();
  expect(g.target()!.at).toEqual(dest);
  expect(g.progress.save.coins).toBe(coins);
  expect(g.log.tracked()).toEqual(story);
});

it('gives each district two voiced replies with routable leads and preserves read and replied state on disk', async () => {
  const {game:g,tick} = await walk('a city calling');
  for (const flag of CONNECTION_FLAGS) g.log.raise(flag);
  tick(15);
  expect(calls(g)).toEqual(ORDER);
  expect(unreadCount(g)).toBe(6);
  const coin = g.progress.save.coins;
  for (const d of ORDER) {
    for (const r of REPLIES) {
      const lines = exchange(d,r).map(words);
      expect(lines.map(l=>l.through)).toEqual(['speaker','speaker','speaker']);
      expect(lines[0].who).toEqual(lines[2].who);
      expect(lines[1].who).toEqual('courier');
      expect(lines.map(l=>l.text).join(' ')).not.toContain('[');
      expect(lead(g,d,r).path?.site, d+' '+r).toMatchObject({district:d,kind:r});
    }
  }
  readCall(g,'market');
  callBack(g,'vein','radio');
  callBack(g,'vein','radio');
  expect(unreadCount(g)).toBe(4);
  expect(g.progress.save.coins).toBe(coin);
  const disk = read(write(g.kept()));
  if (!disk || disk === 'newer') throw Error('The local band must survive a save');
  const back = await walk('a city calling', disk.save);
  back.tick(15);
  expect(unreadCount(back.game)).toBe(4);
  expect(answered(back.game,'vein','radio')).toBe(true);
  expect(answered(back.game,'vein','board')).toBe(false);
  expect(answered(back.game,'market','radio')).toBe(false);
  expect(back.game.chapter!.signals.saved).toHaveLength(0);
});

it('replays an already recovered tape lead or a mid-air reply without replacing an existing walk', async () => {
  const {game:g,hero,tick} = await walk('still listening');
  tick(16);
  callBack(g,'square','board');
  const pin = g.directions.active;
  expect(pin?.site.kind).toBe('board');
  hero.teleport({...hero.pos,y:hero.pos.y+2});
  tick();
  expect(lead(g,'square','radio').reason).toContain('solid ground');
  callBack(g,'square','radio');
  expect(g.directions.active).toBe(pin);
  g.log.raise('radio-square');
  expect(lead(g,'square','radio').reason).toContain('Tape saved');
  callBack(g,'square','radio');
  expect(g.directions.active).toBe(pin);
});

it('replaces a rapid second reply without talking over a line or repeating the original call', () => {
  expect(queueCall(['radio.square-find','radio.square-tip','radio.join','mei.help'], 'radio.square-call', exchange('square','board')))
    .toEqual(['radio.square-work','radio.square-job','radio.join','mei.help']);
  expect(queueCall(['radio.square-tip','radio.join'], 'radio.square-find', exchange('square','radio')))
    .toEqual(['radio.square-tip','radio.join']);
  expect(queueCall(['radio.square-tip','radio.join'], 'radio.square-find', exchange('market')))
    .toEqual(['radio.market-call','radio.join']);
});
