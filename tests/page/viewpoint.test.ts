import { expect, it } from 'vitest';
import { Viewpoint } from '../../pages/one/viewpoint';
import { RULES } from '../../src/combat/data';
import { settingsPage } from '../../src/menu/pages/settings';

const cam = {
  eye: { x: 0,y:3,z:4 }, look: { yaw: 1.1,pitch: -.61 },
  yaw: .72, pitch: .31, roll: .14, shakes: 1, fov:52, near:.1, heroShown: true,
};
const feet = { x: 5,y: 250,z: 117 };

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

it('explains the switch in the normal settings without adding a disc', () => {
  const rows = JSON.stringify(settingsPage().rows());
  expect(rows).toMatch(/first person/i);
  expect(rows).toMatch(/double.tap/i);
  expect(rows).toMatch(/right stick/i);
});
