import { describe, expect, it } from 'vitest';
import { lengthOf, wordsOf } from '../../src/audio/voices/files';
import { handoff } from '../../src/chapter/stair-hands';
import { EVICTION, KNIFE, MARKS, SHEET } from '../../src/chapter/ward-scenes';
import type { SceneId } from '../../src/quests/types';
import type { SceneData } from '../../src/scene/data';
import { Score } from '../../src/scene/score';

function staging(data: SceneData, take: number) {
  const score = new Score(data, { take: () => take, length: lengthOf, words: wordsOf });
  const base = { ...data.origin!, yaw: 0 };
  const live = { aspect: 16 / 9, base, hero: { pos: base, facing: 0, vel: { x: 0, y: 0, z: 0 } } };
  function at(t: number) {
    const cast = new Map(Object.keys(data.cast).map(who => [who, { ...score.actor(who, t, live), talk: 0 }]));
    handoff(data.id as SceneId, t, score, cast);
    return (who: string) => cast.get(who)!;
  }
  return { at, base, line: (key: string) => score.lines.find(l => l.id === key)! };
}

describe('Tenement and theatre contacts', () => {
  for (const take of [1, 2]) {
    it(`opens the tenant’s fingers and crouches within reach of the second bowl (take ${take})`, () => {
      const keys = staging(EVICTION, take);
      const clenched = keys.at(.43)('tenant').contact!, released = keys.at(.88)('tenant').contact!;
      expect(released.curl!).toBeLessThan(clenched.curl!);
      expect(released.right!.x - keys.base.x).toBeCloseTo(.021);
      const soup = staging(MARKS, take);
      const actor = soup.at(soup.line('you.heat').t + .12)('courier');
      expect(actor.low).toBe(true);
      expect(actor.contact!.right!.y - soup.base.y).toBeLessThan(.2);
      const p = actor.pos, rim = actor.contact!.right!;
      expect(Math.hypot(p.x - rim.x, p.z - rim.z)).toBeLessThan(.57);
      expect(soup.at(soup.line('ling.blue').t)('courier').low).toBe(false);
    });

    it(`holds the wrist through the call for light and lifts the carbon off the bench (take ${take})`, () => {
      const knife = staging(KNIFE, take);
      const a = knife.at(knife.line('fong.light').end);
      expect(a('fong').contact!.weight).toBe(1);
      expect(a('courier').seat).toBe(.499);
      const press = knife.at(knife.line('ling.switch').t)('ling');
      expect(press.contact!.right!.x - knife.base.x).toBeCloseTo(1.433);
      const sheet = staging(SHEET, take), lift = sheet.line('ling.ink').t;
      const flat = sheet.at(lift)('ling').contact!, up = sheet.at(lift + 1)('ling').contact!;
      for (const hand of [flat.left!, flat.right!]) expect(hand.y - sheet.base.y).toBeGreaterThan(.984);
      expect(up.left!.pinch && up.right!.pinch).toBe(true);
      expect(up.right!.y - up.left!.y).toBeCloseTo(.137);
      expect(sheet.at(lift + 1)('courier').contact!.left).toEqual(a('courier').contact!.left);
    });
  }
});
