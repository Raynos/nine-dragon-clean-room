import { expect, it } from 'vitest';
import type { Frame } from '../../src/mmo/hud/aside';
import type { Box } from '../../src/mmo/hud/city-map';
import { frameOf, openLabel, stackPlate } from '../../src/mmo/hud/float';
import { pointerBox } from '../../src/mmo/hud/over';

const portrait = (b: Box, occupied: Frame[]) => {
  const at = openLabel(b,390,844,occupied), f = frameOf(at);
  expect(f.left).toBeGreaterThan(0);
  expect(f.right).toBeLessThan(390);
  expect(f.top).toBeGreaterThan(0);
  expect(f.bottom).toBeLessThan(844);
  for (const r of occupied) {
    expect(f.left>r.right || f.right<r.left || f.top>r.bottom || f.bottom<r.top).toBe(true);
  }
  occupied.push(f);
  return at;
};

it('keeps the three rooftop hits, the parry and the guard name readable together', () => {
  // 390 × 844, first turn on the cable car. Two hits and the parry shared
  // the guard's name while the active target frame was just above it.
  const busy = [
    { left:60, right:330, top:210, bottom:247 },
    { left:150, right:238, top:299, bottom:331 },
  ];
  for (const b of [
    { x:239, foot:341, half:56, high:18 }, { x:205, foot:342, half:25, high:38 },
    { x:260, foot:339, half:25, high:38 }, { x:212, foot:346, half:25, high:38 },
  ]) {
    const at = portrait(b,busy);
    expect(Math.hypot(at.x-b.x,at.foot-b.foot)).toBeLessThan(105);
  }
});

it('keeps the whole value inside both edges and off Jump', () => {
  const jump = { left:237, right:297, top:644, bottom:704 };
  for (const x of [1,246,388]) portrait({ x, foot:674, half:33, high:20 },[jump]);
});

it('uses the nearest gap between the active readouts, without touching a free one', () => {
  const b = {x:152,foot:320,half:31,high:26};
  const at = portrait(b,[{left:116,right:202,top:300,bottom:330},{left:85,right:203,top:260,bottom:288}]);
  expect(at.x).toBe(b.x);
  expect(at.foot).toBeGreaterThan(330);
  expect(openLabel(b,390,844,[])).toEqual(b);
});

it('stacks the three names as they cross on the roof and holds every letter inside the glass', () => {
  const taken: Frame[] = [];
  for (const x of [12,30,48]) {
    const b = { x,foot:328,half:44,high:32 };
    const label = stackPlate(b,390,taken), frame = frameOf(label);
    expect(frame.left).toBeGreaterThan(0);
    for (const r of taken) expect(frame.bottom).toBeLessThan(r.top);
    taken.push(frame);
  }
  const other = stackPlate({x:387,foot:315,half:44,high:32},390,taken);
  expect(frameOf(other).right).toBeLessThan(390);
  expect(other.foot).toBe(315);
});

it('puts the parry near the attacking guard when a second name lies just under the target bar', () => {
  const busy = [
    {left:60,right:330,top:210,bottom:247},
    {left:81,right:160,top:258,bottom:287},
    {left:121,right:209,top:296,bottom:327},
  ];
  const warn = { x:169,foot:292,half:54,high:30 };
  const at = portrait(warn,busy);
  expect(Math.hypot(at.x-warn.x,at.foot-warn.foot)).toBeLessThan(80);
});

it('slides the 5 m guard arrow along the top edge beside Parry on a phone held across', () => {
  const arrow = pointerBox(396,118,'5 m',844), taken = [
    {left:364,right:468,top:123,bottom:149},
    {left:372,right:459,top:82,bottom:114},
  ];
  const at = openLabel(arrow,844,390,taken,'row');
  expect(at.foot).toBe(arrow.foot);
  expect(frameOf(at).right).toBeLessThan(364);
  // As the lower guard leaves the screen his neighbour is still above.
  // The same arrow must stay on the top rail throughout that turn.
  const next = openLabel(arrow,844,390,taken.slice(1),'row');
  expect(next.foot).toBe(arrow.foot);
  expect(frameOf(next).right).toBeLessThan(372);
  const side = pointerBox(26,154,'7 m',844);
  const shifted = openLabel(side,844,390,[{left:33,right:100,top:158,bottom:183}],'column');
  expect(shifted.x).toBe(side.x);
  expect(shifted.foot).toBeLessThan(158);
});

it('keeps the nearer opening at a fractional text width and follows a chain of blocked heights', () => {
  const b = { x:88.5, foot:151, half:21.4, high:26 };
  const at = openLabel(b,390,844,[{left:85,right:91.7,top:109,bottom:281}]);
  expect(at.x).toBeCloseTo(117.1);
  expect(at.foot).toBe(151);
  const taken = [
    {left:46,right:146,top:248,bottom:348},
    {left:55,right:134,top:221,bottom:245},
    {left:38,right:181,top:322,bottom:384},
  ];
  for (const order of [taken,taken.slice().reverse()]) {
    const next = openLabel({...b,foot:268},390,844,order,'column');
    expect(next.foot).toBe(217);
  }
});

it('raises a passing plate above both Jump and Hook on a sideways phone', () => {
  const plate = { x:739, foot:198, half:47, high:33 };
  const at = stackPlate(plate,844,[
    {left:691,right:751,top:190,bottom:250}, {left:751,right:811,top:171,bottom:231},
  ]);
  expect(at.x).toBe(739);
  expect(at.foot).toBeLessThan(171);
});
