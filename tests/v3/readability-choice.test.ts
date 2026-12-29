// M20 uses a tick for progress. The player can release, change fingers or open a menu between two ticks.
import { PerspectiveCamera } from 'three/webgpu';
import { afterEach, expect, it } from 'vitest';
import { Hand } from '../../src/combat/bot';
import { rebind, USUAL } from '../../src/core/keys';
import { M } from '../../src/metrics';
import { CHOICE, HE, OPTIONS, SHE, walkArrow } from '../../src/one/m20/end';
import { DOOR_MARKS, doorWalk } from '../../src/one/m20/evening';
import { Pull, PULL } from '../../src/one/m20/lever';
import { ROOF } from '../../src/one/roof/roof';
import { apart, grips, Tags, tagsNow } from '../../src/one/m20/tags';
import { thumbLayout } from '../../src/ui/thumbs';

const active: Tags[] = [];
function choice() {
  const hand = new Hand(), camera = new PerspectiveCamera(45, 16 / 9);
  const anchors = { cut: SHE, turn: ROOF.lever, hand: HE };
  const tags = new Tags({ hand, camera }, OPTIONS.map(t => ({ ...t, act: 'interact', at: () => anchors[t.id] })), CHOICE.holds);
  active.push(tags);
  return tags;
}
afterEach(() => {
  for (const t of active.splice(0)) t.stop();
  expect(tagsNow()).toEqual([]);
});

const ticks = Math.round(CHOICE.holds / M.tick);
function run(tags: Tags, n: number) {
  for (let i = 0; i < n; i++) {
    const id = tags.tick(M.tick);
    if (id) return id;
  }
  return null;
}

it.each(['cut', 'turn', 'hand'])('%s needs a fresh full hold even after a release between pictures', id => {
  const tags = choice();
  tags.press(id);
  expect(run(tags, ticks - 1)).toBeNull();
  expect(tags.full.get(id)).toBeGreaterThan(0.95);
  tags.lets(id);
  expect(tags.full.get(id)).toBe(0);
  tags.press(id);
  expect(run(tags, ticks - 1)).toBeNull();
  expect(run(tags, 2)).toBe(id);
});

it('a second finger cannot accidentally choose by outlasting the first', () => {
  const tags = choice();
  tags.press('hand');
  run(tags, 10);
  tags.press('turn');
  expect(run(tags, ticks)).toBeNull();
  tags.lets('hand');
  expect(run(tags, ticks + 5)).toBeNull();
  tags.lets('turn');
  tags.press('turn');
  expect(run(tags, ticks + 1)).toBe('turn');
});

it('a hidden control forgets its owner and any half finished hold', () => {
  const tags = choice();
  tags.press('cut');
  run(tags, 30);
  tags.shows(false);
  tags.shows(true);
  expect(run(tags, ticks)).toBeNull();
  expect(tags.holds('cut')).toBe(false);
});

it('the deed keys are three distinct editable bindings', () => {
  const keys = { ...USUAL }, caps = () => OPTIONS.map(t => keys[t.key]);
  expect(caps()).toEqual(['Digit1', 'Digit2', 'Digit3']);
  rebind(keys, OPTIONS[0].key, 'KeyH');
  rebind(keys, OPTIONS[1].key, 'Digit3');
  expect(caps()).toEqual(['KeyH', 'Digit3', 'Digit2']);
});

it('one press never confirms, holding never repeats and cancellation forgets the pending action', () => {
  const t = choice();
  t.switchMode();
  const tap = (id: string) => { t.press(id); t.lets(id); return t.tick(M.tick); };
  t.press('cut');
  t.press('cut');
  expect(run(t, ticks * 2)).toBeNull();
  t.lets('cut');
  t.cancel();
  expect(tap('cut')).toBeNull();
  expect(tap('hand')).toBeNull();
  t.shows(false); t.shows(true);
  expect(tap('hand')).toBeNull();
  expect(tap('turn')).toBeNull();
  expect(tap('turn')).toBe('turn');
});

it('the hand that was already down at the cut to the lever needs a new press', () => {
  const hand = new Hand();
  hand.press('interact');
  const t = new Tags({ hand, camera: new PerspectiveCamera() }, [{ id: 'his', text: 'Pull', act: 'interact', at: () => ROOF.lever }]);
  active.push(t);
  expect(t.pulling()).toBe(false);
  hand.release('interact');
  expect(t.pulling()).toBe(false);
  hand.press('interact');
  expect(t.pulling()).toBe(true);
  t.shows(false);
  t.shows(true);
  expect(t.pulling()).toBe(false);
  expect(t.pulling()).toBe(false);
});

it.each([true, false])('the lever follows the real catch, including release and the way back up (shared %s)', shared => {
  const hand = new Hand(), pull = new Pull();
  const sides = [{ id: 'pull', text: 'Pull', act: 'interact' as const, at: () => ROOF.lever }];
  const tags = new Tags({ hand, camera: new PerspectiveCamera() }, shared ? sides : [...sides, { id: 'other', text: 'Other', act: 'attack', at: () => ROOF.lever }]);
  active.push(tags);
  const go = (seconds: number) => {
    for (let i = 0; i < Math.ceil(seconds / M.tick); i++) pull.tick(M.tick, tags.pulling());
  };
  hand.press('interact');
  go(0.5);
  if (!shared) { expect(pull.progress).toBe(0); hand.press('attack'); }
  go(PULL.down + 0.6);
  expect(pull.progress).toBeGreaterThan(0.4);
  expect(pull.progress).toBeLessThan(1);
  tags.cancel();
  go(PULL.back + PULL.catches);
  expect(pull.lost).toBe(1);
  expect(pull.progress).toBe(0);
  hand.release('interact'); hand.release('attack');
  go(0.1);
  for (const t of tags.tags) tags.press(t.id);
  go(PULL.down + PULL.catches - 0.1);
  tags.lets('pull'); tags.press('pull');
  go(0.2);
  expect(pull.lost).toBe(2);
  expect(pull.caught).toBe(false);
  tags.cancel(); go(PULL.back + 0.1);
  tags.switchMode();
  for (const t of tags.tags) { tags.press(t.id); tags.lets(t.id); }
  go(PULL.down + PULL.catches - 0.1);
  expect(pull.caught).toBe(false);
  go(0.2);
  expect(pull.progress).toBe(1);
  tags.shows(false); go(PULL.over);
  expect(pull.over).toBe(true);
});

it('the walk points to the red door in the local view, then to the mat from beside it', () => {
  const start = DOOR_MARKS.start.at;
  expect(doorWalk(start, -0.5, true)).toMatchObject({ press: 'walk', text: expect.stringMatching(/^↖.*red door.*hat/i) });
  expect(doorWalk(start, Math.PI - 0.5, true).text).toMatch(/^↘/);
  expect(doorWalk({ ...start, z: 5.1 }, 0, false).text).toMatch(/^←.*mat/);
});

it('the walk towards the lens starts forward and turns back towards the sword', () => {
  const yaw = -Math.PI / 2;
  expect(walkArrow(HE, ROOF.lever, yaw)).toBe('↑');
  expect(walkArrow(ROOF.lever, HE, yaw)).toBe('↓');
});

it.each([false, true])('the signs clear the instruction and the resting thumbs with safe areas (left %s)', left => {
  for (const [w, h, top, side, bottom] of [
    [320, 568, 0, 0, 0], [375, 667, 0, 0, 0], [390, 844, 47, 0, 34],
    [667, 375, 0, 0, 0], [844, 390, 0, 47, 21], [932, 430, 0, 59, 21],
  ] as const) {
    const safe = { top, right: side, bottom, left: side };
    const thumbs = thumbLayout(w, h, safe, left);
    const pair = grips(w, h, safe, false, left), single = grips(w, h, safe, true, left);
    expect(pair[1]![0] - pair[0]![0]).toBeGreaterThan(120);
    expect(pair[left ? 1 : 0]).toEqual([thumbs.rest.x, thumbs.rest.y]);
    expect(single).toEqual([pair[left ? 0 : 1]]);
    for (const [x,y] of pair) {
      expect(x - 60).toBeGreaterThanOrEqual(side);
      expect(x + 60).toBeLessThanOrEqual(w - side);
      expect(y + 30).toBeLessThanOrEqual(h - bottom);
    }
    for (const y of [0, h / 2, h]) for (const x of [0, w / 2, w]) {
      const centers = apart([[x,y],[x,y],[x,y]], Math.min(130, w * 0.24), w, h, true, safe);
      for (const [i, [a,b]] of centers.entries()) {
        const middle = left ? w - a : a;
        expect(b - 30).toBeGreaterThan(top + (h > w ? 184 : 60));
        expect(b + 30).toBeLessThanOrEqual(h - bottom);
        if (i) expect(b - centers[i-1]![1]).toBeGreaterThanOrEqual(66);
        for (const d of [thumbs.rest, ...Object.values(thumbs.buttons)]) {
          const dx = Math.max(0, Math.abs(d.x - middle) - Math.min(0.23 * w, 80));
          const dy = Math.max(0, Math.abs(d.y - b) - 30);
          expect(Math.hypot(dx, dy), w + '×' + h).toBeGreaterThanOrEqual(d.r);
        }
      }
    }
  }
});
