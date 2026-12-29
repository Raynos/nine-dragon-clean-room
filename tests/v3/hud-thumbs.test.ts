// Rotating the phone used to put the technique disc on the opposite side of
// Cut. Exercise the two orientations in pairs, including a notch and chin.
import { expect, it } from 'vitest';
import { clearHand, onGlass } from '../../src/mmo/hud/over';
import { edgePlaces, SPRINT_R, TechniqueGesture, Thumbs, thumbLayout, type Disc, type Insets } from '../../src/ui/thumbs';

type View = [number, number, Insets];
it('keeps a goal and its metres away from the Night Market hand, even when the hand spans the centre', () => {
  for (const left of [false,true]) for (const text of ['5 m','800 m','1120 m']) {
    const x = left ? 26 : 294;
    expect(onGlass(left ? -12 : 332,320,650)).toBe(x);
    expect(onGlass(x,320,650)).toBe(x);
    expect(onGlass(332,650,320)).toBe(332);
    const hand = { top:289,bottom:362,left:left?12:58,right:left?262:308 };
    const track = {top:128,bottom:251,left:left?12:120,right:left?200:308};
    expect(clearHand(x,344,text,320,650,[hand],track,null)).toBe(394);
    expect(clearHand(x,344,text,320,568,[hand],track,null)).toBeNull();
    expect(clearHand(x,344,text,320,650,[],track,null)).toBe(344);
    expect(clearHand(x,344,text,320,650,[hand],track,{left:0,right:320,top:355,bottom:423})).toBeNull();
    expect(clearHand(x,344,text,1280,720,[hand],track,null)).toBe(344);
    expect(clearHand(x,344,text,650,320,[hand],track,null)).toBe(344);
  }
});

it('accounts for the extra width of a four-digit route label and chooses the nearest gap by the thumb', () => {
  const side = { top:438,bottom:514,left:331,right:382 };
  expect(clearHand(301,468,'1120 m',393,852,[side],null,null)).toBe(406);
  expect(clearHand(301,468,'5 m',393,852,[side],null,null)).toBe(468);
  expect(clearHand(366,471,'5 m',393,852,[side],null,null)).toBe(406);
  expect(clearHand(366,480,'5 m',393,852,[side],null,null)).toBe(546);
});
const screens: [View, View][] = [
  [[320, 568, { top: 0, bottom: 0, left: 0, right: 0 }], [568, 320, { top: 0, bottom: 0, left: 0, right: 0 }]],
  [[375, 667, { top: 24, bottom: 21, left: 0, right: 0 }], [667, 331, { top: 0, bottom: 21, left: 44, right: 0 }]],
  [[402, 874, { top: 62, bottom: 34, left: 0, right: 0 }], [874, 402, { top: 0, bottom: 21, left: 0, right: 62 }]],
];
const clear = (a: Disc, b: Disc) => Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;

for (const left of [false, true]) for (const [portrait, landscape] of screens) {
  const hand = left ? 'left' : 'right';
  it(`keeps techniques inward from Cut through a turn, ${portrait[0]}px ${hand} hand`, () => {
    for (const [w, h, safe] of [portrait, landscape]) {
      const layout = thumbLayout(w, h, safe, left), { attack, holster } = layout.buttons;
      expect((holster.x - attack.x) * (left ? 1 : -1)).toBeGreaterThan(0);
      expect(holster.y).toBeLessThan(attack.y);
      const { ask } = edgePlaces(w, h, safe, left);
      const dx = Math.max(0, Math.abs(ask.x - holster.x) - (ask.wide - ask.r));
      expect(Math.hypot(dx, ask.y - holster.y)).toBeGreaterThan(ask.r + holster.r);
      const gesture = new TechniqueGesture(1, layout, holster.x, holster.y, 0);
      expect(gesture.discs[0].y - 60).toBeGreaterThanOrEqual(safe.top);
      for (const d of [holster, ...gesture.discs]) {
        expect(d.r * 2).toBeGreaterThanOrEqual(44);
        expect(d.x - d.r).toBeGreaterThanOrEqual(safe.left);
        expect(d.x + d.r).toBeLessThanOrEqual(w - safe.right);
        expect(d.y - d.r).toBeGreaterThanOrEqual(safe.top);
        expect(d.y + d.r).toBeLessThanOrEqual(h - safe.bottom);
        expect(clear(d, { ...layout.rest, r: SPRINT_R })).toBeGreaterThan(0);
      }
      for (const [i, d] of gesture.discs.entries()) {
        gesture.move(d.x, d.y);
        expect(gesture.selected).toBe(i);
        gesture.move(holster.x, holster.y);
        expect(gesture.selected).toBe(-1);
      }
    }
  });

  it(`allows moving, hooking and aiming then cancels on rotation, ${portrait[0]}px ${hand} hand`, () => {
    const first = thumbLayout(...portrait, left), next = thumbLayout(...landscape, left);
    const held = new Set<string>(), cancelled: string[] = [];
    let run = 0, look = 0;
    const t = new Thumbs({
      set: (a, down) => { if (down) held.add(a); else held.delete(a); },
      cancel: a => { held.delete(a); cancelled.push(a); },
      setTouchMove: (_x, y) => { run = y; }, addTouchLook: x => { look += x; },
    }, first);
    t.show(['grapple', 'attack', 'holster']);
    const hook = first.buttons.grapple;
    t.down(1, first.rest.x, first.rest.y);
    t.move(1, first.rest.x, first.rest.y - SPRINT_R - 1);
    t.down(2, hook.x, hook.y);
    t.move(2, hook.x - 18, hook.y);
    t.move(2, hook.x - 41, hook.y);
    expect(held.has('grapple')).toBe(true);
    expect(look).toBe(-23);
    expect(run).toBe(1);
    t.resize(next);
    expect(held.size).toBe(0);
    expect(run).toBe(0);
    expect(cancelled).toEqual(['sprint', 'grapple']);
    t.show(['aim', 'fire']);
    const aim = next.buttons.aim;
    t.down(3, aim.x, aim.y);
    expect(held.has('aim')).toBe(true);
    t.up(3, true);
    expect(cancelled.at(-1)).toBe('aim');
  });
}
