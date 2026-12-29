import { expect, test } from 'vitest';
import { pickAnchor } from '../../src/core/hook';
import { hooks } from '../../src/districts/kite-roofs/hooks';
import { MARKS, onwards, UNDER_HIGH, upTo } from '../../src/one/m16/ridge';
import { irons } from '../../src/one/stories/city/their-windows';
import { anchorOf } from '../../src/zone/hooks';
// @ts-expect-error The production walker uses browser JavaScript.
import { matchesRoof, roofCue } from '../../tools/v3/journey-street.mjs';
// @ts-expect-error The ordinary street offers are JavaScript too.
import { presses } from '../../tools/chain/rounds.mjs';

const stopped = { x: 172.38392158721584, y: 395.1167322763977, z: -155.48104031754963 };
const start = { grounded: true, roams: true, prompt: { press: 'grapple', text: 'Hook' },
  ...stopped, goal: { at: MARKS.start!.at, to: upTo(stopped, MARKS.start!.at) } };
const anchors = hooks.map(q => anchorOf(q, 'kite-roofs'));

test('the earned stop below the roof is outside door reach even though Hook is offered', () => {
  expect(presses(start)).toBeNull();
  expect(roofCue(start)).not.toBeNull();
  for (const change of [{ use: 'Open' }, { grounded: false }, { down: true }, { black: true }, { fights: true },
    { prompt: undefined }, { prompt: { press: 'grapple', text: 'Haul' } },
    { goal: { to: { ...stopped, y: stopped.y + 1.5 } } }, { goal: { to: { ...start.goal.to, z: -190 } } }])
    expect(roofCue({ ...start, ...change })).toBeNull();
});

test.each([
  { at: stopped, to: start.goal.to, id: 'w1' },
  { at: UNDER_HIGH, to: onwards(UNDER_HIGH), id: 'e3' },
])('the camera can pick the offered $id ring from the arrow alone', ({ at, to, id }) => {
  const [iron] = irons(at);
  expect(iron).toMatchObject({ word: 'Hook', by: 'grapple', first: true });
  const state = { ...start, ...at, goal: { to } };
  const { yaw, pitch } = roofCue(state), c = Math.cos(pitch);
  const view = { x: -Math.sin(yaw) * c, y: Math.sin(pitch), z: -Math.cos(yaw) * c };
  const picked = pickAnchor({ eye: { ...at, y: at.y + 1.6 }, heading: 0, view }, anchors, () => true);
  expect(picked).toBe(anchors[hooks.findIndex(h => h.id === id)]);
  expect(matchesRoof(state, picked)).toBe(true);
  for (const ring of [null, { ...picked, take: true }, { ...picked, y: at.y }, { ...picked, x: to.x + 10 }])
    expect(matchesRoof(state, ring)).toBe(false);
});
