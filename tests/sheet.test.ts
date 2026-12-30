// P30: every row of the control sheet is pressed on the real input, by key, by gamepad and by thumb, and no two share a press.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Input, type Action } from '../src/core/input';
import { DEEDS, USUAL, readKeys, type Deed } from '../src/core/keys';
import { clashes, discOf, padAction, press, SHEET, THUMB_HOLD, type Way, type WayId } from '../src/core/sheet';
import { RULES } from '../src/combat/data';
import { edgePlaces, SPRINT_R, TechniqueGesture, Thumbs, thumbLayout, type Insets, type ThumbAction } from '../src/ui/thumbs';

afterEach(() => vi.unstubAllGlobals());
const NOT_ACTIONS = ['walk', 'look', 'glide'], rows = (Object.entries(SHEET) as [WayId, Way][]).filter(([id]) => !NOT_ACTIONS.includes(id)) as [Action, Way][];

function hands() {
  const canvas = Object.assign(new EventTarget(), { requestPointerLock: () => Promise.resolve() }), win = new EventTarget();
  const buttons = Array.from({ length: 16 }, () => ({ pressed: false })), pad = { axes: [0, 0, 0, 0], buttons, connected: true, index: 0 };
  vi.stubGlobal('document', Object.assign(new EventTarget(), { hidden: false, pointerLockElement: null })); vi.stubGlobal('window', win); vi.stubGlobal('navigator', { getGamepads: () => [pad] });
  const input = new Input(canvas as unknown as HTMLElement);
  let t = 0;
  return { input, buttons, wait: (s: number) => { for (const to = t + s; t < to; t += 1 / 60) input.update(t); }, key: (code: string, down: boolean) => win.dispatchEvent(Object.assign(new Event(down ? 'keydown' : 'keyup'), { code, repeat: false })) };
}
/** did it come through: a press, or for the run a button that is down */
const came = (input: Input, a: Action): boolean => (a === 'sprint' ? input.isHeld('sprint') || input.isHeld('dodge') : input.consume(a));

describe('the control sheet', () => {
  it('has no two rows on one press, and says so when it has', () => {
    expect(clashes()).toEqual([]);
    expect(clashes({ ...SHEET, bag: { ...SHEET.bag, pad: 8 } })).toHaveLength(2);
    expect(clashes({ ...SHEET, reload: { ...SHEET.reload, thumbHow: 'tap' } })).toHaveLength(1);
  });
  it('every key that can be set is on it', () => { expect([...new Set(Object.values(SHEET).flatMap((w) => w.keys))].sort()).toEqual((Object.keys(DEEDS) as Deed[]).sort()); });
  it.each(rows)('%s by key', (a, w) => {
    const { input, key, wait } = hands(); input.rangedMode = w.hand === 'bow';
    key(USUAL[w.keys[0]], true); wait(0.05); expect(came(input, a)).toBe(true);
  });
  it.each(rows)('%s by gamepad', (a, w) => {
    const { input, buttons, wait } = hands(); input.rangedMode = w.hand === 'bow';
    if (w.held) { buttons[10].pressed = true; wait(0.05); }
    buttons[w.pad as number].pressed = true; wait(0.05); expect(came(input, a)).toBe(true);
  });
  it('a gamepad button does one thing at a time', () => {
    for (let b = 0; b < 16; b++) for (const bow of [true, false]) for (const held of [true, false]) { const a = padAction(b, bow, held); if (a) expect(SHEET[a].hand === undefined || SHEET[a].hand === (bow ? 'bow' : 'blade'), `${b} ${a}`).toBe(true); }
  });
  it.each(rows.filter(([, w]) => !/^(ask|corner|menu|fly)/.test(w.thumb)))('%s by thumb', (a, w) => {
    const { input, wait } = hands(), l = thumbLayout(402, 874, { top: 62, right: 0, bottom: 34, left: 0 }), t = new Thumbs(input, l); input.rangedMode = w.hand === 'bow';
    if (w.thumb === 'rim') { t.down(1, l.rest.x, l.rest.y); t.move(1, l.rest.x, l.rest.y - SPRINT_R - 2); wait(0.05); return void expect(came(input, a)).toBe(true); }
    if (w.thumb === 'double') {
      t.down(1, 235, 275); t.up(1); wait(.05);
      expect(came(input,a)).toBe(false);
      t.down(2, 239, 273); t.up(2);
      return void expect(came(input,a)).toBe(true);
    }
    const d = l.buttons[w.thumb as ThumbAction];
    if (w.thumbHow === 'slide') { const g = new TechniqueGesture(1, l, d.x, d.y, 0), to = g.discs[w.to!]; g.move(to.x, to.y); return void expect(g.selected).toBe(w.to); }
    t.show([w.thumb as ThumbAction]); t.down(1, d.x, d.y); wait(0.05);
    if (a === 'heavy') { wait(RULES.holdHeavy); return void expect(input.heldFor('attack')).toBeGreaterThanOrEqual(RULES.holdHeavy); }
    if (a === 'reload') { expect(input.consume('reload')).toBe(false); wait(THUMB_HOLD); expect(input.consume('reload')).toBe(true); wait(1); return void expect(input.consume('reload')).toBe(false); }
    expect(came(input, a)).toBe(true);
  });
  it('the corners and the press for something to use lie on no disc, whichever hand', () => {
    for (const [w, h, s] of [[402, 874, [62, 0, 34, 0]], [874, 402, [0, 62, 21, 62]], [402, 680, [0, 0, 0, 0]], [750, 330, [0, 0, 21, 0]], [320, 568, [0, 0, 0, 0]], [667, 331, [0, 0, 0, 0]]] as [number, number, number[]][]) for (const left of [false, true]) {
      const safe: Insets = { top: s[0], right: s[1], bottom: s[2], left: s[3] }, l = thumbLayout(w, h, safe, left), e = edgePlaces(w, h, safe, left), discs = [...Object.values(l.buttons), { ...l.rest, r: SPRINT_R }];
      expect(Math.abs(e.map.x - e.menu.x)).toBeGreaterThan(e.map.r * 2);
      for (const d of discs) {
        for (const c of [e.map, e.menu]) expect(Math.hypot(c.x - d.x, c.y - d.y) - c.r - d.r, `corner, ${w} by ${h}`).toBeGreaterThan(0);
        const dx = Math.max(0, Math.abs(e.ask.x - d.x) - (e.ask.wide - e.ask.r)), dy = e.ask.y - d.y; expect(Math.hypot(dx, dy) - e.ask.r - d.r, `use, ${w} by ${h} ${left}`).toBeGreaterThan(0);
      }
    }
  });
  it('says what to press, as it is written', () => {
    expect(press('jump', 'desktop', { ...USUAL, jump: 'KeyN' })).toEqual({ hold: false, caps: ['N'] });
    expect(press('glide', 'gamepad', USUAL)).toEqual({ hold: true, caps: ['A'] });
    expect(press('walk', 'desktop', USUAL).caps).toEqual(['W', 'A', 'S', 'D']);
    expect(press('heavy', 'touch', USUAL)).toEqual({ hold: true, caps: ['Cut'] });
    expect([discOf('glide'), discOf('walk'), discOf('interact')]).toEqual(['jump', null, null]);
  });
});

it('switches view only on a deliberate double tap clear of buttons, with the stick still live', () => {
  const { input } = hands(), l = thumbLayout(402,874,{ top: 62, right: 0, bottom: 34, left: 0 });
  let time = 0;
  const t = new Thumbs(input,l,() => time);
  const tap = (x: number,y: number,duration = 45) => {
    t.down(1,x,y); time += duration; t.up(1); time += 60;
  };
  t.down(2,l.rest.x,l.rest.y);
  t.move(2,l.rest.x,l.rest.y-45);
  tap(240,275); tap(243,271);
  expect(input.consume('view')).toBe(true);
  expect(t.uses('stick')).toBe(true);
  tap(204,280); tap(340,280);
  expect(input.consume('view')).toBe(false);
  time += 700; tap(341,281);
  expect(input.consume('view')).toBe(false);
  t.down(3,340,280); t.move(3,210,280); t.move(3,340,280); t.up(3); tap(340,280);
  expect(input.consume('view')).toBe(false);
  t.releaseAll(); tap(340,280);
  expect(input.consume('view')).toBe(false);
  tap(340,280,310);
  expect(input.consume('view')).toBe(false);
  const jump = l.buttons.jump;
  tap(jump.x,jump.y); tap(jump.x,jump.y);
  expect(input.consume('view')).toBe(false);
  expect(input.consume('jump')).toBe(true);
});

it('keeps a customised T and finds the view switch an unused key on an old save', () => {
  const { view: unused, ...old } = USUAL;
  expect(unused).toBe('KeyT');
  const keys = readKeys({ ...old, grapple: 'KeyT' });
  expect(keys.grapple).toBe('KeyT');
  expect(keys.view).not.toBe('KeyT');
  expect(press('view','desktop',keys).caps).toEqual([keys.view.slice(3)]);
  expect(press('view','touch',keys).caps).toEqual(['Double tap the view']);
  expect(discOf('view')).toBeNull();
});

// (the checker's play on 22 December: "Side button Block" on a laptop, whose trackpad has none)
it('tells nobody to press a button that a trackpad does not have', () => {
  expect(press('parry', 'desktop', USUAL).caps).toEqual(['X']);
  for (const [id] of rows) expect(press(id, 'desktop', USUAL).caps.join()).not.toMatch(/side/i);
});
