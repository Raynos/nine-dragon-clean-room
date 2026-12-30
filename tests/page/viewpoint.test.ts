import { expect, it } from 'vitest';
import { Viewpoint } from '../../pages/one/viewpoint';
import { RULES, WEAPONS } from '../../src/combat/data';
import { settingsPage } from '../../src/menu/pages/settings';

const cam = {
  eye: { x: 0,y:3,z:4 }, look: { yaw: 1.1,pitch: -.61 },
  yaw: .72, pitch: .31, roll: .14, shakes: 1, fov:52, near:.1, heroShown: true,
};
const feet = { x: 5,y: 250,z: 117 };

it('looks under the actual lower palm through a bank and hands the exact angle back to a swipe', () => {
  for (const aspect of [.46,1.6]) for (const forward of [.02,.11]) {
    const view = new Viewpoint(), orbit = { ...cam, yaw:0,pitch:-.1 };
    const hand = new Array<number>(16).fill(0);
    hand[12]=feet.x+.03; hand[13]=feet.y+RULES.eyeHeight+.3; hand[14]=feet.z-forward;
    view.toggle();
    view.begin('glide',true,false);
    const step = (guide: number | null) => {
      view.followGrip(1,feet,hand);
      return view.lens(null,orbit,feet,1/30,false,aspect,guide);
    };
    let lens = step(.18);
    for (let i=0;i<28;i++) {
      const was = lens.look.pitch;
      lens = step(.18);
      expect(Math.abs(lens.look.pitch-was)).toBeLessThan(2/30);
    }
    // Read the landing of the real grip on the image plane. It belongs
    // under the upper rim, clear of the horizon and the centre of play.
    const target = Math.atan2(hand[13]-lens.eye.y,lens.eye.z-hand[14]);
    const screen = Math.tan(target-lens.look.pitch)/Math.tan(lens.fov*Math.PI/360);
    expect(screen).toBeGreaterThan(.5);
    expect(screen).toBeLessThan(.82);
    expect(lens.eye.z-feet.z).toBeGreaterThan(.02);
    const last = lens.look.pitch;
    orbit.pitch -= .22;
    expect(step(null).look.pitch).toBeCloseTo(last-.22,5);
    orbit.pitch = -.3;
    expect(step(null).look.pitch).toBeCloseTo(-.3,5);
    expect(orbit.yaw).toBe(0);
  }
});

it('starts behind the traveller, then keeps his actual aim even through a bank and a dive', () => {
  const view = new Viewpoint();
  const display = () => view.lens(null,cam,feet,1/30,false,.46);
  view.begin('move',true,false);
  expect(display()).toMatchObject({ eye: cam.eye,look: cam.look,hero:true });
  view.toggle();
  for (const mode of ['move','glide','dive','glide','move'] as const) {
    expect(view.begin(mode,true,false)).toBe(true);
    const lens = display();
    expect(lens.look).toEqual({ yaw:cam.yaw,pitch:cam.pitch });
    expect(lens.eye.y).toBeCloseTo(250+RULES.eyeHeight,2);
    expect(lens.fov).toBeGreaterThan(cam.fov);
    expect(lens.hero).toBe(false);
  }
  view.toggle();
  expect(view.begin('move',true,false)).toBe(false);
  expect(display().eye).toBe(cam.eye);
});

it('gives a film or bow the entire lens, steps out for a fight and returns to the chosen view', () => {
  const view = new Viewpoint(), borrowed = { eye: feet, look: cam.look, fov:42 };
  view.toggle();
  expect(view.begin('move',true,false)).toBe(true);
  expect(view.lens(borrowed,cam,feet,1/30,true,1.6)).toBe(borrowed);
  expect(view.inside).toBe(false);
  expect(view.begin('move',false,false)).toBe(false);
  expect(view.begin('move',true,true)).toBe(false);
  expect(view.begin('hang',true,false)).toBe(false);
  expect(view.begin('move',true,false)).toBe(true);
  expect(view.lens(null,cam,feet,1/30,true,1.6)).toBe(view.eyes);
  expect(view.inside).toBe(true);
});

it('can look over a shoulder without wrenching the committed edge from its mark', () => {
  const view = new Viewpoint(), orbit = { ...cam, yaw: .6 };
  view.toggle();
  view.begin('move',true,false);
  const facing = Math.PI, move = WEAPONS.jian.lights[0];
  const cut = { yaw:facing, t:move.wind, pitch:-.1, move, weapon:'jian' as const,
    lunge:0, late:0, hit:new Set<never>(), arc:move.arc };
  expect(view.lens(null,orbit,feet,1/30,true,1.6).look.yaw).toBeCloseTo(orbit.yaw,5);
  expect(view.bearing(facing,cut)).toBeCloseTo(cut.yaw,5);
  const free = view.bearing(facing);
  expect(free-facing).toBeGreaterThan(.4);
  const t = (move.end+move.wind+move.active)/2;
  expect(view.bearing(facing,{ ...cut,t })).toBeCloseTo((free+facing)/2,5);
  expect(view.bearing(facing,{ ...cut,t:move.end })).toBeCloseTo(free,5);
});

it('explains the switch in the normal settings without adding a disc', () => {
  const rows = JSON.stringify(settingsPage().rows());
  expect(rows).toMatch(/first person/i);
  expect(rows).toMatch(/double.tap/i);
  expect(rows).toMatch(/right stick/i);
});

it('turns the suspended shoulders toward the gaze without changing the route or planted feet', () => {
  const view = new Viewpoint();
  expect(view.bearing(.8)).toBe(.8);
  view.toggle();
  for (const mode of ['move','glide','dive','glide','move'] as const) {
    view.begin(mode,true,false);
    const lens = view.lens(null,cam,feet,1/30,false,.46);
    for (const heading of [-5,-1,0,1,4,8]) {
      const turn = view.bearing(heading);
      if (mode === 'move') expect(turn).toBe(heading);
      else expect(Math.cos(turn-lens.look.yaw)).toBeLessThan(-.96);
    }
  }
});

it('faces the walking body into the turn while the controls can still move backwards', () => {
  const view = new Viewpoint(), down = { ...cam,pitch:-1.35 };
  view.toggle();
  for (let i=0;i<50;i++) {
    const yaw = down.yaw = i*Math.PI/24;
    view.begin('move',true,false);
    const lens = view.lens(null,down,feet,1/30,true,.46);
    expect(lens.look.yaw).toBe(yaw);
    expect(Math.cos(view.bearing(.7)-yaw)).toBeLessThan(-.96);
    expect(view.bearing(yaw)).toBeCloseTo(yaw+Math.PI);
  }
  view.begin('move',true,true);
  expect(view.bearing(.7)).toBe(.7);
});

it('takes a manual swipe at the exact current pitch on rising or diving', () => {
  for (const hz of [20,30,60,120]) {
    const view = new Viewpoint(), orbit = { ...cam,pitch:-.1 };
    view.toggle();
    view.begin('glide',true,false);
    const lens = (guide?: number | null) => view.lens(null,orbit,feet,1/hz,false,1.6,guide).look.pitch;
    let last = lens();
    for (const guide of [.56,-.58]) {
      for (let i=0;i<hz;i++) {
        const p = lens(guide);
        expect(Math.abs(p-last)*hz).toBeLessThan(2);
        last = p;
      }
      expect(last).toBeCloseTo(orbit.pitch+guide,2);
      orbit.pitch += .07;
      expect(lens(null)).toBeCloseTo(last+.07,5);
      expect(lens()).toBeCloseTo(last+.07,5);
      last += .07;
    }
    expect(orbit.yaw).toBe(cam.yaw);
  }
});
