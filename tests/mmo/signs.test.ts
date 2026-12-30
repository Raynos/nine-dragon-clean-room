// The names of the signs over things in the picture: where two would touch, the nearer keeps its name and the other shows only its drawing.
import { expect, it } from 'vitest';
import { touch, type Box } from '../../src/mmo/hud/city-map';
import { pointerBox } from '../../src/mmo/hud/over';
import { clearSpeech, lower, mayName, slid, type Hung } from '../../src/mmo/hud/signs';
import { thumbLayout } from '../../src/ui/thumbs';

it('keeps the words at Dragon Gate clear of both the 40 m readout and the active quest', () => {
  for (const [w,h,x,y,foot] of [[402,874,234,234,308], [393,852,229,231.5,300], [320,568,182,231.5,261], [430,932,250,249,329]] as const) {
    const goal = pointerBox(x,y,'40 m',w), line = { x:140, foot, high:59, half:130 };
    const { rest, buttons } = thumbLayout(w,h,{left:0,right:0,top:0,bottom:0});
    const visible = [rest,buttons.grapple,buttons.jump,buttons.attack,buttons.dodge,buttons.parry];
    const blocked = (b: Box) => b.foot-b.high<201 || b.x-b.half<10 || visible.some(d =>
      touch(b,{x:d.x,half:d.r,foot:d.y+d.r,high:2*d.r},6));
    const placed = clearSpeech(line,[goal],blocked);
    expect(touch(line,goal)).toBe(true);
    expect(touch(placed,goal,6)).toBe(false);
    expect(blocked(placed)).toBe(false);
    expect(placed.x).toBe(140);
  }
});

it('keeps a nearby speaker attached to their words when another goal or hint blocks a move', () => {
  const goal = pointerBox(530,300,'95 m',1100), side = pointerBox(530,381,'10 m',1100);
  const line = { x:400, foot:340, high:55, half:130 };
  const placed = clearSpeech(line,[goal,side],b=>b.foot<300);
  expect(placed.foot).toBe(340);
  expect(placed.x).toBeGreaterThan(365);
  expect(touch(placed,goal,6)).toBe(false);
  expect(touch(placed,side,6)).toBe(false);
  expect(clearSpeech(placed,[goal,side],()=>false)).toBe(placed);
  expect(clearSpeech(line,[goal,side],()=>true)).toBe(line);
});

const sign = (name: string, x: number, more: Partial<Hung> = {}): Hung => ({ x, y: 300, scale: 1, name, art: 34, had: true, ...more });
it('leaves the name to the nearer of two that would touch, and both to those that do not', () => {
  expect(mayName([sign('Dice table', 600), sign('Three cards', 640)])).toEqual([true, false]);
  expect(mayName([sign('Three cards', 640), sign('Dice table', 600)])).toEqual([true, false]);
  expect(mayName([sign('Dice table', 600), sign('Three cards', 760)])).toEqual([true, true]);
  expect(mayName([sign('Dice table', 600), sign('Three cards', 640, { y: 220 })])).toEqual([true, true]);
});
it('keeps a name off the drawing of a nearer one, but a nameless one takes no more room than its drawing', () => {
  expect(mayName([sign('', 600, { y: 262 }), sign('Three cards', 640)])).toEqual([false, false]);
  expect(mayName([sign('', 600), sign('Three cards', 640)])).toEqual([false, true]);
});
it('gives a third its name where the second lost it', () => {
  expect(mayName([sign('Dice table', 600), sign('Three cards', 660), sign('Tea cart', 720)])).toEqual([true, false, true]);
});
it('does not flicker: a name that is away comes back only with room to spare', () => {
  const at = (x: number, had: boolean): boolean => mayName([sign('Dice table', 600), sign('Three cards', x, { had })])[1]!;
  expect([at(688, true), at(688, false), at(700, false)]).toEqual([true, false, true]);
});
it('keeps what a passer-by says off the box with his goals: right under it, and elsewhere where it was', () => {
  const box = { left: 512, bottom: 152 }; // (a phone held across, 24 December 2026: "Will I get that cleaver back?" lay over the goal)
  expect(lower(494, 150, 130, 56, box)).toBe(214); expect(lower(300, 150, 130, 56, box)).toBe(150); expect(lower(494, 260, 130, 56, box)).toBe(260); expect(lower(494, 150, 130, 56, null)).toBe(150);
});
it('keeps a name whole in the picture beside a sign at its edge, and over the sign everywhere else', () => {
  const half = 'The Odds'.length * 4; expect(slid(195, 'The Odds', 1, 390)).toBe(0);
  for (const x of [-15, 0, 28, 380, 405]) { const at = x + slid(x, 'The Odds', 1, 390); expect(at - half).toBeGreaterThanOrEqual(0); expect(at + half).toBeLessThanOrEqual(390); }
  // (one that has moved over takes its room there)
  expect(mayName([sign('Tea cart', 80), sign('The Odds', 0)])).toEqual([true, true]); expect(mayName([sign('Tea cart', 80), sign('The Odds', 0, { slid: 38 })])).toEqual([true, false]);
});
