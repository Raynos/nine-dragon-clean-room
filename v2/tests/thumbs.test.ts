// The touch controls without a page: the layout fits the phone, fingers do what they should, and the whole
// test course can be played by two thumbs.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Physics } from '../src/core/physics';
import { Place } from '../src/core/place';
import { buildCourse, type Course } from '../src/course/course';
import { M } from '../src/metrics';
import { ALWAYS, SPRINT_R, STICK_R, Thumbs, thumbLayout, type Insets, type ThumbAction } from '../src/ui/thumbs';
import { Bot, Pad, rig, ThumbPad } from './bot';
import { hookUp, jumpAt, rideUpdraft, walkAt } from './runs';

const none: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
const UP: Insets = { top: 62, right: 0, bottom: 34, left: 0 }, SIDE: Insets = { top: 0, right: 62, bottom: 21, left: 62 };
const SCREENS: [string, number, number, Insets][] = [
  ['portrait 402x874', 402, 874, UP],
  ['landscape 874x402', 874, 402, SIDE],
  ['portrait in Safari, bars showing', 402, 680, none],
  ['landscape in Safari, bars showing', 750, 330, { ...none, bottom: 21 }],
  ['the smallest iPhone', 320, 568, none],
];

/** what can be on the screen at once (combat/kit.ts) */
const KITS: readonly (readonly ThumbAction[])[] = [[...ALWAYS, 'attack'], [...ALWAYS, 'attack', 'holster', 'nextMelee'], [...ALWAYS, 'fire', 'aim', 'holster']];

describe('the layout', () => {
  for (const [name, w, h, safe] of SCREENS) for (const left of [false, true]) for (const kit of KITS) {
    it(`${name}, ${left ? 'left-handed, ' : ''}${kit.slice(3).join(' ')}: inside the safe area, thumb sized, nothing touching`, () => {
      const l = thumbLayout(w, h, safe, left), discs = [...kit.map((a) => l.buttons[a]), { ...l.rest, r: SPRINT_R }];
      for (const d of discs) {
        expect(d.x - d.r).toBeGreaterThanOrEqual(safe.left);
        expect(d.x + d.r).toBeLessThanOrEqual(w - safe.right);
        expect(d.y - d.r).toBeGreaterThanOrEqual(safe.top);
        expect(d.y + d.r).toBeLessThanOrEqual(h - safe.bottom);
        expect(d.r * 2).toBeGreaterThanOrEqual(44); // Apple's least
        for (const o of discs) if (o !== d) expect(Math.hypot(o.x - d.x, o.y - d.y)).toBeGreaterThan(o.r + d.r);
      }
      expect(l.rest.x).toBeLessThan(l.stickZone.x1); expect(l.rest.x).toBeGreaterThan(l.stickZone.x0);
      expect(l.rest.y).toBeGreaterThan(l.stickZone.y0);
    });
  }
});

describe('fingers', () => {
  const layout = thumbLayout(402, 874, UP), B = layout.buttons;
  const hand = () => { const p = new ThumbPad(layout); return { p, t: p.thumbs }; };

  it('the stick comes to the thumb; a small push is a walk, the rim a run, past it a sprint', () => {
    const { p, t } = hand();
    t.down(7, 60, 600);
    expect(p.move).toEqual({ x: 0, y: 0 });
    t.move(7, 60, 600 - STICK_R * 0.4);
    expect(p.move.y).toBeGreaterThan(0.2); expect(p.move.y).toBeLessThan(0.45);
    t.move(7, 60, 600 - STICK_R);
    expect(p.move.y).toBeCloseTo(1); expect(p.isHeld('sprint')).toBe(false);
    t.move(7, 60, 600 - SPRINT_R - 1);
    expect(p.move.y).toBeCloseTo(1); expect(p.isHeld('sprint')).toBe(true);
    t.up(7);
    expect(p.move).toEqual({ x: 0, y: 0 }); expect(p.isHeld('sprint')).toBe(false);
  });
  it('left-handed: the stick is under the right thumb, the buttons and the look under the left', () => {
    const p = new ThumbPad(thumbLayout(874, 402, { ...SIDE, left: 62, right: 0 }, true)), t = p.thumbs, b = t.layout.buttons;
    expect(t.layout.rest.x).toBe(874 - 96); // (the island is on the left here: nothing is cut off on the right)
    expect(b.jump.x).toBe(62 + 122.5);
    t.down(1, 800, 300); t.move(1, 800 + SPRINT_R + 1, 300);
    expect(p.move.x).toBeCloseTo(1); expect(p.isHeld('sprint')).toBe(true);
    t.down(2, b.jump.x, b.jump.y); expect(p.isHeld('jump')).toBe(true);
    t.up(2); t.down(3, 300, 200); expect(t.uses('look')).toBe(true);
  });
  it('a thumb that slides far off drags the stick along, so turning round is never a long way', () => {
    const { p, t } = hand();
    t.down(1, 100, 800); t.move(1, 100, 500);
    t.move(1, 100, 500 + STICK_R * 1.7 + STICK_R);
    expect(p.move.y).toBeCloseTo(-1);
  });
  it('move, look and jump at once, each by its own finger', () => {
    const { p, t } = hand();
    t.down(1, 80, 700); t.move(1, 80, 640);
    t.down(2, 300, 400); t.move(2, 330, 390);
    t.down(3, B.jump.x, B.jump.y);
    expect(p.move.y).toBeCloseTo(1);
    expect(p.turned).toEqual({ x: 30, y: -10 });
    expect(p.isHeld('jump')).toBe(true);
    t.up(2);
    expect(p.isHeld('jump')).toBe(true); expect(p.move.y).toBeCloseTo(1);
  });
  it('a tap on a button never turns the camera; a drag from it does, and keeps it held', () => {
    const { p, t } = hand();
    t.down(1, B.jump.x, B.jump.y); t.move(1, B.jump.x + 6, B.jump.y - 4);
    expect(p.turned).toEqual({ x: 0, y: 0 });
    t.move(1, B.jump.x + 20, B.jump.y); t.move(1, B.jump.x - 40, B.jump.y);
    expect(p.turned.x).toBe(-60);
    expect(p.isHeld('jump')).toBe(true);
  });
  it('a lost finger, a turned phone: nothing stays down', () => {
    const { p, t } = hand();
    t.down(1, 80, 700); t.move(1, 80, 600); t.down(2, B.jump.x, B.jump.y);
    t.resize(thumbLayout(874, 402, SIDE));
    expect(p.move).toEqual({ x: 0, y: 0 });
    for (const a of ['jump', 'sprint'] as const) expect(p.isHeld(a)).toBe(false);
    t.move(1, 80, 500); t.up(1); // the old fingers are nobody now
    expect(p.move).toEqual({ x: 0, y: 0 });
  });
  it('asks for nothing the keyboard has not got', () => {
    const asked = new Set<string>();
    const t = new Thumbs({ setTouchMove() {}, addTouchLook() {}, set: (a) => void asked.add(a) }, layout);
    for (let x = 2; x < 402; x += 8) for (let y = 2; y < 874; y += 8) { t.down(1, x, y); t.move(1, x, y - 90); t.up(1); }
    expect([...asked].sort()).toEqual(['dodge', 'grapple', 'jump', 'sprint']);
  });
});

describe('the course by two thumbs', () => {
  let place: Place, course: Course;
  beforeAll(async () => {
    Bot.hands = () => new ThumbPad(thumbLayout(402, 874, UP));
    course = buildCourse();
    place = new Place(await Physics.create(), course);
  });
  afterAll(() => { Bot.hands = () => new Pad(); });

  it('sprints from the stick alone, and runs again after a walk', async () => {
    const b = new Bot(await rig(), { x: 0, y: 50, z: 25 }), p = b.pad as ThumbPad, r = p.thumbs.layout.rest;
    p.thumbs.down(1, r.x, r.y); p.thumbs.move(1, r.x, r.y - SPRINT_R - 2);
    b.run(1);
    expect(Math.hypot(b.hero.vel.x, b.hero.vel.z)).toBeCloseTo(M.sprintSpeed, 1);
    p.thumbs.move(1, r.x, r.y - STICK_R * 0.4); b.run(0.3);
    p.thumbs.move(1, r.x, r.y - STICK_R); b.run(1);
    expect(Math.hypot(b.hero.vel.x, b.hero.vel.z)).toBeCloseTo(M.runSpeed, 1);
  });
  it('step and slope', () => { for (const id of ['step', 'slope'] as const) expect(walkAt(place, course.stations[id].inside), id).toBe(true); });
  it('both ledges, at the limit and at the fair size', () => {
    for (const l of [course.stations.ledgeJump.inside, course.stations.ledgeJump.design!]) expect(jumpAt(place, l)).toBe(true);
    for (const l of [course.stations.ledgeDoubleJump.inside, course.stations.ledgeDoubleJump.design!]) expect(jumpAt(place, l, { double: true })).toBe(true);
  }, 30_000); // a second or two alone; the fights run beside it
  it('all three gaps, at the limit and at the fair size', () => {
    const S = course.stations;
    for (const k of ['inside', 'design'] as const) {
      expect(jumpAt(place, S.gapRun[k]!), k).toBe(true);
      expect(jumpAt(place, S.gapSprint[k]!, { sprint: true }), k).toBe(true);
      expect(jumpAt(place, S.gapDouble[k]!, { sprint: true, double: true }), k).toBe(true);
    }
  });
  it('the hook, two hooks up, and the updraft', () => {
    expect(hookUp(place, course.stations.hook.inside, 1)).toBe(true);
    expect(hookUp(place, course.stations.climb.inside, 2)).toBe(true);
    expect(rideUpdraft(place, course.stations.updraft.inside).ok).toBe(true);
  });
});
