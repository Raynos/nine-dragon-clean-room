import { expect, it } from 'vitest';
import { SkyLights } from '../../src/districts/dragon-gate/sky-lights';
import { rank } from '../../src/look/turns';

it('opens gently with reduced motion and keeps the salute and its reports', () => {
  const s = new SkyLights(true), eye = { x: 4, y: 260, z: 112 };
  const rise = (gentle: boolean) => {
    s.flow.gentle = gentle;
    s.flow.salute('return');
    let peak = 0, sparks = 0, flash = 0, reports = 0, firstLight = 0;
    for (let i = 0; i < 170; i++) {
      s.advance(1/45, eye, cue => { if (cue === 'break') reports++; });
      const g = s.mesh.geometry, light = g.getAttribute('aHeat');
      for (let j = 0; j < g.drawRange.count/6*4; j += 4) {
        const value = light.getX(j)+light.getY(j)+light.getZ(j);
        sparks += value;
        if (s.flow.shells[3]!.age < .083) firstLight = Math.max(firstLight,value);
        peak = Math.max(peak,value);
      }
      for (const shell of s.flow.shells) flash = Math.max(flash,shell.power);
    }
    s.clear();
    return { peak, sparks, flash, reports, firstLight };
  };
  const full = rise(false), low = rise(true);
  expect(low.reports).toBe(3);
  expect(low.peak).toBeLessThan(full.peak*.28);
  expect(low.sparks).toBeGreaterThan(full.sparks*.04);
  expect(low.firstLight).toBeLessThan(full.firstLight*.1);
  expect(low.flash).toBeLessThan(.075);
  s.dispose();
});

it('ranks the powder at the volley, before the first light leaves the rail', () => {
  const s = new SkyLights(false), hero = { x: -10.3, y: 250, z: 117.6 };
  try {
    expect(rank(s.smoke.mesh, hero)).toBe(rank(s.mesh, hero));
    expect(rank(s.smoke.mesh, hero)).toBeLessThan(0);
    s.warm();
    // A busy street may accept only one new shader every third frame.
    for (let i = 0; i < 6; i++) {
      s.advance(1 / 30, hero);
      expect(s.smoke.mesh.visible && s.mesh.visible).toBe(true);
      for (const id of ['iRight', 'iUp']) {
        const axis = s.smoke.mesh.geometry.getAttribute(id);
        expect(Math.hypot(axis.getX(0), axis.getY(0), axis.getZ(0))).toBe(0);
      }
    }
  } finally { s.dispose(); }
});

it.each([false, true])('lights the moving powder inside a red shell after the core flash has died, phone %s', phone => {
  const s = new SkyLights(phone), eye = { x: 5.2, y: 262.1, z: 114.4 };
  const g = s.smoke.mesh.geometry, p = g.getAttribute('iCloud'), light = g.getAttribute('iGlow');
  const b = s.flow.shells[1]!;
  try {
    s.flow.salute('rise');
    s.advance(b.delay + .54, eye);
    let hot = 0;
    for (let j = 0; j < g.instanceCount; j++) {
      const d = Math.hypot(p.getX(j) - b.x, p.getY(j) - b.y, p.getZ(j) - b.z);
      if (d > 3 && d < 13 && light.getX(j) > .8 && light.getX(j) > 2 * light.getY(j) && p.getW(j) > .12) hot++;
    }
    expect(hot).toBeGreaterThan(8);
  } finally { s.dispose(); }
});

it('resolves the jade grains as separate hot points inside small fading halos', () => {
  const sky = new SkyLights(false);
  sky.flow.salute('return');
  sky.advance(.81, { x: 2, y: 255, z: 111 });
  const g = sky.mesh.geometry, p = g.getAttribute('position'), heat = g.getAttribute('aHeat');
  let halos = 0, points = 0;
  for (let i = 0; i < g.drawRange.count / 6 * 4; i += 4) {
    const green = heat.getY(i);
    if (green < 3 * heat.getX(i)) continue;
    const r = Math.hypot(p.getX(i) - p.getX(i+1), p.getZ(i) - p.getZ(i+1)) / 2;
    if (r > 4) continue; // the flash of the shell
    if (green > 3) {
      points++; expect(r).toBeLessThan(.26);
    } else {
      halos++; expect(r).toBeLessThan(1);
    }
  }
  expect(points).toBeGreaterThan(25);
  expect(halos).toBe(points);
  sky.dispose();
});

it.each([false, true])('the next burst lights the last bank of smoke as it moves downwind, phone %s', phone => {
  const s = new SkyLights(phone), eye = { x: 2, y: 255, z: 111 };
  const { mesh } = s.smoke, g = mesh.geometry;
  expect(mesh.visible).toBe(false);
  expect(mesh.frustumCulled).toBe(false);
  s.flow.salute('rise');
  s.advance(.4, eye);
  expect(mesh.visible).toBe(true);
  const pos = g.getAttribute('iCloud'), light = g.getAttribute('iGlow');
  const first = s.flow.shells[0];
  const hottest = () => {
    let highest = 0;
    for (let j = 0; j < g.instanceCount; j++) {
      if (Math.abs(pos.getX(j) - first.x) < 6 && Math.abs(pos.getY(j) - first.y) < 6)
        highest = Math.max(highest, light.getX(j));
    }
    return highest;
  };
  s.advance(1.23, eye);
  const before = hottest();
  s.advance(.06, eye);
  expect(hottest()).toBeGreaterThan(before);
  s.advance(2, eye);
  expect(g.instanceCount).toBeGreaterThan(0);
  expect(pos.getX(0)).toBeGreaterThan(first.x);
  expect(pos.getY(0)).toBeGreaterThan(first.y);
  expect(pos.getW(0)).toBeGreaterThan(0);
  expect(g.instanceCount).toBeLessThanOrEqual(pos.count);
  s.advance(4, eye);
  expect(mesh.visible).toBe(false);
  s.flow.salute('return');
  s.advance(.45, eye);
  expect(mesh.visible).toBe(true);
  s.clear();
  expect(mesh.visible).toBe(false);
  s.dispose();
});

it.each([false, true])('draws both volleys within the same buffer, sleeping between visits, phone %s', phone => {
  const lights = new SkyLights(phone), { mesh } = lights;
  const eye = { x: 3, y: 263, z: 114 };
  expect(mesh.visible).toBe(false);
  // A degenerate warm-up quad is not the bounds of the live stream.
  expect(mesh.frustumCulled).toBe(false);
  lights.warm();
  lights.advance(.03, eye);
  expect(mesh.visible).toBe(true);
  for (let i = 0; i < 12; i++) lights.advance(1 / 30, eye);
  expect(mesh.visible).toBe(false);
  lights.flow.salute('rise');
  lights.advance(.1, eye);
  expect(mesh.visible).toBe(true);
  const g = mesh.geometry;
  const p = g.getAttribute('position'), heat = g.getAttribute('aHeat');
  let largest = 0, biggest = 0;
  for (let i = 0; i < 270; i++) {
    if (i === 31) lights.flow.salute('return');
    lights.advance(1 / 30, eye);
    if (!mesh.visible) continue;
    const vertices = g.drawRange.count / 6 * 4;
    expect(vertices).toBeLessThanOrEqual(p.count);
    largest = Math.max(largest, vertices);
    for (let j = 0; j < vertices; j += 17) {
      biggest = Math.max(biggest, heat.getX(j), heat.getY(j), heat.getZ(j));
      if (!(p.getY(j) > 215 && p.getY(j) < 315)) throw Error('Invalid spark height ' + p.getY(j));
    }
  }
  expect(biggest).toBeGreaterThan(4);
  expect(biggest).toBeLessThan(80);
  expect(largest).toBeGreaterThan(3000);
  expect(mesh.visible).toBe(false);
  expect(g.getAttribute('position')).toBe(p);
  lights.flow.salute('rise');
  lights.advance(.1, eye);
  lights.clear();
  expect(mesh.visible).toBe(false);
  lights.dispose();
});
