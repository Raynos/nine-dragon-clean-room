// The city behind the playable towers must stay put when the camera goes
// round the block. It used to be drawn on the sky, always 250 m below us.
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { positionWorldDirection } from 'three/tsl';
import { expect, it } from 'vitest';
import { coast, oppositeBank } from '../../../src/look/light/harbour';
import { terminals } from '../../../src/look/light/terminal';
import { first } from '../../../src/look/turns';
import { Day } from '../../../pages/city/day';

it('projects the lower city from the moving eye in the existing sky shader', () => {
  const canvas = { width: 8, height: 8, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => null } as unknown as HTMLCanvasElement;
  const r = new THREE.WebGPURenderer({ canvas }) as unknown as Record<string, any>;
  r.hasFeature = () => true;
  r._bindings = undefined;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), day = new Day();
  const m = new THREE.MeshBasicNodeMaterial();
  m.colorNode = day['behind'](positionWorldDirection);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(), m);
  scene.add(sky);
  const b = r.backend.createNodeBuilder(sky, r);
  b.scene = scene; b.camera = camera; b.material = m; b.context.material = m;
  b.lightsNode = r.lighting.getNode(scene, camera);
  b.environmentNode = null; b.fogNode = null; b.clippingContext = null; b.build();
  const shader = b.fragmentShader as string;
  expect(shader.includes('waterline')).toBe(true);
  expect(shader.includes('shorePosition')).toBe(true);
  expect(shader.includes('headlandHeight')).toBe(true);
  expect(shader.includes('headlandNormal')).toBe(true);
  expect(shader.includes('ferryImage')).toBe(true);
  expect(shader.includes('textureSample')).toBe(false);
  // Every invocation has to see its neighbours before the shader can
  // skip the sea above the horizon, or skip streets over open water.
  const angle = shader.indexOf('shorePixel =');
  const horizon = shader.lastIndexOf('if (', shader.indexOf('waterline ='));
  const sea = shader.indexOf('if (', shader.indexOf('shoreColour ='));
  const ship = shader.indexOf('ferryImage =');
  expect(angle).toBeGreaterThan(0);
  expect(horizon).toBeGreaterThan(angle);
  expect(sea).toBeGreaterThan(horizon);
  expect(ship).toBeGreaterThan(sea);
  // Cross-island traffic belongs to the land. Compute it only below
  // the horizon and past the waterline, with explicit pixel footprints.
  const lane = shader.indexOf('harbourLane =');
  expect(lane).toBeGreaterThan(sea);
  expect(shader.indexOf('harbourTraffic =')).toBeGreaterThan(lane);
  expect(shader.indexOf('moonPath =')).toBeGreaterThan(sea);
  expect(shader.slice(horizon)).not.toContain('fwidth(');
  // The tiny rooms on top are pumps and lift gear. They used to carry
  // the same wall of lit windows as the flats they serve.
  const bank = oppositeBank(day['way'], day['under'], day['far'], false);
  scene.add(bank);
  const n = r.backend.createNodeBuilder(bank, r);
  n.scene = scene; n.camera = camera; n.material = bank.material; n.context.material = bank.material;
  n.lightsNode = r.lighting.getNode(scene, camera);
  n.environmentNode = null; n.fogNode = null; n.clippingContext = null; n.build();
  const wall = n.fragmentShader as string;
  expect(wall.includes('plantRoom')).toBe(true);
  expect(wall).toContain('serviceShaft');
  // The opaque stair core must cover glass and its interior lamps together.
  expect(wall).toContain('stairCore');
  expect(wall).toContain('mendedRender');
  expect(wall).toContain('harbourGlass');
  expect(n.vertexShader).toContain('gantryPoint');
  expect(n.vertexShader).toContain('harbourEnd');
  expect(n.vertexShader).toContain('harbourSide');
  // The glass uses the point already projected by the ferry vertex
  // shader. It mustn't rotate every ferry again at each window pixel.
  expect(wall).not.toContain('sin(');
  expect(wall.includes('textureSample')).toBe(false);
  bank.geometry.dispose(); bank.material.dispose();

  const sheet = new THREE.Texture();
  const roofs = oppositeBank(day['way'],day['under'],day['far'],false,false,undefined,undefined,undefined,sheet);
  scene.add(roofs);
  const yard = r.backend.createNodeBuilder(roofs, r);
  yard.scene = scene; yard.camera = camera; yard.material = roofs.material; yard.context.material = roofs.material;
  yard.lightsNode = r.lighting.getNode(scene, camera);
  yard.environmentNode = null; yard.fogNode = null; yard.clippingContext = null; yard.build();
  const yards = yard.fragmentShader as string;
  expect(yards.match(/textureSampleGrad\(/g)).toHaveLength(1);
  const select = yards.lastIndexOf('if (', yards.indexOf('textureSampleGrad('));
  expect(select).toBeGreaterThan(yards.lastIndexOf('dpdy('));
  expect(yards).not.toMatch(/textureSample\(/);
  roofs.geometry.dispose(); roofs.material.dispose(); sheet.dispose(); day.dispose();
});

it('keeps the roof yards in a single mipmapped sheet small enough for the opposite bank', () => {
  const data = new Uint8Array(readFileSync(new URL('../../../src/look/painted/roofyards.ktx2',import.meta.url)));
  const field = (at: number) => new DataView(data.buffer).getUint32(at,true);
  expect([field(20),field(24),field(40)]).toEqual([512,512,10]);
  expect(data.byteLength).toBeLessThan(80_000);
});

it('puts the cranes clear of both ferries with a landing for the load at each end', () => {
  const { parts } = terminals(coast);
  const loads = parts.filter(b => b.part === -13);
  expect(loads.length).toBeGreaterThanOrEqual(6);
  for (const b of parts) {
    const travel = b.part! <= -11 && b.part! >= -13 ? 23 : 0;
    const reach = Math.hypot(b.x, b.z) - Math.hypot(b.deep, b.wide) * .5 - travel;
    expect(reach).toBeGreaterThan(453 + 18);
  }
  for (const load of loads) {
    const c = Math.cos(load.turn), s = Math.sin(load.turn);
    for (const end of [-23, 23]) {
      const pad = parts.find(b => {
        if (b.part !== -5 || b.turn !== load.turn) return false;
        const x = load.x + c * end - b.x, z = load.z + s * end - b.z;
        return Math.abs(x * c + z * s) * 2 + load.deep <= b.deep && Math.abs(z * c - x * s) * 2 + load.wide <= b.wide;
      });
      expect(pad).toBeDefined();
      expect(pad!.base + pad!.high).toBeCloseTo(load.base, 4);
    }
    const ropes = parts.filter(b => b.part === -12 && b.seed === load.seed && b.turn === load.turn);
    const dolly = parts.find(b => b.part === -11 && b.seed === load.seed && b.turn === load.turn);
    const legs = parts.filter(b => b.part === -6 && b.base === 0 && b.seed === load.seed && b.turn === load.turn);
    expect(legs).toHaveLength(4);
    for (const leg of legs) {
      const along = (leg.z - load.z) * c - (leg.x - load.x) * s;
      expect(Math.abs(along) - leg.wide / 2).toBeGreaterThan(load.wide / 2);
    }
    expect(ropes).toHaveLength(2);
    for (const rope of ropes) {
      expect(rope.base).toBeCloseTo(load.base + load.high);
      expect(rope.base + rope.high).toBeCloseTo(dolly!.base);
    }
  }
});

it('puts the skyline and stepped spire at the same world positions at both levels of detail', () => {
  const day = new Day();
  const horizon = (phone: boolean): number[][] => {
    const bank = oppositeBank(day['way'], day['under'], day['far'], phone), g = bank.geometry;
    const p = g.getAttribute('iHarbour'), s = g.getAttribute('iPlot');
    const towers: number[][] = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = p.getY(i), h = s.getY(i);
      if (Math.hypot(x, z) > 2030) towers.push([x, z, y - h / 2, y + h / 2, s.getZ(i)]);
    }
    g.dispose(); bank.material.dispose();
    return towers;
  };
  const all = horizon(false);
  expect(all.length).toBeGreaterThan(170);
  expect(horizon(true)).toEqual(all);
  const peak = all.reduce((a, b) => a[3] > b[3] ? a : b);
  expect(peak[3]).toBeGreaterThan(530);
  expect(peak[0] / peak[1]).toBeCloseTo(-.24 / .97, 4);
  const spire = all.filter(t => t[0] === peak[0] && t[1] === peak[1]).sort((a, b) => a[2] - b[2]);
  expect(spire.length).toBeGreaterThanOrEqual(4);
  expect(spire[0][2]).toBeCloseTo(0);
  for (let i = 1; i < spire.length; i++) {
    expect(spire[i][2]).toBeCloseTo(spire[i - 1][3]);
    expect(spire[i][4]).toBeLessThan(spire[i - 1][4]);
  }
  day.dispose();
});

it('keeps the omitted sloping end facing away even above the highest district', () => {
  const day = new Day();
  const bank = oppositeBank(day['way'], day['under'], day['far'], false), g = bank.geometry;
  const p = g.getAttribute('iHarbour'), s = g.getAttribute('iPlot'), axes = g.getAttribute('iTurn');
  let checked = 0;
  for (let i = 0; i < p.count; i++) {
    if (axes.getW(i) !== -.75) continue;
    const along = Math.abs(p.getZ(i) * axes.getX(i) - p.getX(i) * axes.getY(i));
    const top = s.getY(i), half = s.getZ(i) * .5;
    const slope = .39 * s.getZ(i) / top;
    const up = 900 - p.getY(i) + top / 2;
    // Test the most exposed point of a cylinder around the city,
    // including the diagnostic cameras out over the water.
    expect(along + half - 700 - slope * up).toBeGreaterThan(0);
    checked++;
  }
  expect(checked).toBeGreaterThan(4);
  g.dispose(); bank.material.dispose(); day.dispose();
});

it('connects the estates to the hill offices with occupied low streets', () => {
  const day = new Day();
  for (const phone of [true, false]) {
    const bank = oppositeBank(day['way'], day['under'], day['far'], phone), g = bank.geometry;
    const p = g.getAttribute('iHarbour'), s = g.getAttribute('iPlot');
    let low = 0;
    const rows = new Set<number>();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x,z);
      if (r < 1880 || r > 2340 || s.getY(i) > 58 || s.getY(i) < 7 || p.getY(i) - s.getY(i) / 2 > .01) continue;
      rows.add(Math.floor((Math.atan2(z,x) / Math.PI + 1) * 32));
      low++;
    }
    expect(low).toBeGreaterThan(525);
    expect(rows.size).toBe(64);
    g.dispose(); bank.material.dispose();
  }
  day.dispose();
});

it('breaks up the empty ring between the waterfront and distant offices with streets of flats', () => {
  const day = new Day();
  for (const phone of [true, false]) {
    const bank = oppositeBank(day['way'], day['under'], day['far'], phone), g = bank.geometry;
    const p = g.getAttribute('iHarbour'), sizes = g.getAttribute('iPlot');
    const districts = new Set<number>();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
      if (r < 1440 || r > 2040 || sizes.getY(i) < 76) continue;
      districts.add(Math.floor(12 * Math.atan2(z, x) / Math.PI));
    }
    expect(districts.size).toBeGreaterThanOrEqual(21);
    g.dispose(); bank.material.dispose();
  }
  day.dispose();
});

it('admits the whole bank behind the opening in one batch and leaves depth to the street', () => {
  const day = new Day();
  for (const phone of [true, false]) {
    const scene = new THREE.Scene(), bank = oppositeBank(day['way'], day['under'], day['far'], phone);
    scene.add(bank);
    expect(first(bank, bank.material, null, false)).toBe(true);
    expect(bank.material.depthWrite).toBe(false);
    expect(bank.material.depthTest).toBe(true);
    expect(bank.material.vertexNode).not.toBeNull();
    expect(bank.renderOrder).toBeGreaterThan(0);
    // One side, one end and the roof. Both facing directions are
    // resolved from the moving camera in each lot's local frame.
    expect(bank.geometry.getIndex()!.count).toBe(18);
    const faces = new Map<number, number>();
    const n = bank.geometry.getAttribute('normal');
    for (const v of bank.geometry.index!.array) {
      const normal = n.getX(v) + 2 * n.getY(v) + 3 * n.getZ(v);
      faces.set(normal, (faces.get(normal) ?? 0) + 1);
    }
    expect(faces).toEqual(new Map([[-1,6],[2,6],[-3,6]]));
    const g = bank.geometry, at = g.getAttribute('iHarbour'), plot = g.getAttribute('iPlot'), turn = g.getAttribute('iTurn');
    expect(g.instanceCount).toBe(at.count);
    // A sloping roof can expose both flanks at once from above,
    // and the two halves of a tapered bow meet at the waterline.
    const other = g.getAttribute('iReturn');
    const twice = new Set([-.75, -14, 2, 3]);
    let extra = 0;
    for (let i = 0; i < at.count; i++) {
      const again = twice.has(turn.getW(i));
      if (other.getX(i)) {
        if (!again || !i || other.getX(i-1)) throw Error('Extra flank on a rectangular block');
        for (const a of [turn, at, plot]) for (let j=0; j<4; j++) {
          expect(a.getComponent(i,j)).toBe(a.getComponent(i-1,j));
        }
        extra++;
      } else if (again && other.getX(i+1)!==1) throw Error('Missing the other slope');
    }
    expect(extra).toBeGreaterThan(30);
    expect(extra).toBeLessThan(200);
    expect(g.instanceCount).toBeGreaterThan(1000);
    const triangles = g.instanceCount * g.getIndex()!.count / 3;
    expect(triangles).toBeLessThan(phone ? 32_000 : 75_000);
    let near = Infinity, far = 0, last = Infinity;
    for (let i = 0; i < g.instanceCount; i++) {
      const r = Math.hypot(at.getX(i), at.getZ(i));
      if (turn.itemSize > 2 && turn.getZ(i) !== 0) continue;
      if (r > last + .01) throw new Error('A back row would cover the roof in front of it');
      last = r;
      const half = Math.hypot(plot.getX(i), plot.getZ(i)) / 2;
      near = Math.min(near, r - half);
      far = Math.max(far, r + half);
    }
    expect(near).toBeGreaterThan(Math.hypot(256, 256));
    expect(far).toBeGreaterThan(1200);
    g.dispose(); bank.material.dispose();
  }
  day.dispose();
});

it('keeps the ferries in clear water on both banks of the channel and sends them opposite ways', () => {
  const day = new Day(), bank = oppositeBank(day['way'], day['under'], day['far'], true);
  const g = bank.geometry, at = g.getAttribute('iHarbour'), plot = g.getAttribute('iPlot'), turn = g.getAttribute('iTurn');
  expect(turn.itemSize).toBe(4);
  const lanes = new Set<number>();
  let ferries = 0, wheelhouses = 0, flags = 0;
  for (let i = 0; i < turn.count; i++) {
    const velocity = turn.getZ(i);
    if (velocity === 0) continue;
    lanes.add(Math.sign(velocity));
    const r = Math.hypot(at.getX(i), at.getZ(i)), reach = Math.hypot(plot.getX(i), plot.getZ(i)) / 2;
    expect(r - reach).toBeGreaterThan(Math.hypot(256, 256));
    expect(r + reach).toBeLessThan(660 - 90 - 58 - 24);
    if (turn.getW(i) === 1) ferries++;
    // Each stack is flanked by a small enclosed wheelhouse and an aft
    // flag. Both must clear the canopy without floating over the lights.
    const base = at.getY(i) - plot.getY(i) / 2;
    if (base > 7.5 && plot.getX(i) > 3 && plot.getY(i) > .95) wheelhouses++;
    if (base > 9 && plot.getZ(i) > 1 && plot.getX(i) < .1) {
      const along = -at.getX(i) * turn.getY(i) + at.getZ(i) * turn.getX(i);
      expect(along * velocity).toBeLessThan(0);
      flags++;
    }
  }
  expect([...lanes].sort()).toEqual([-1, 1]);
  expect(ferries).toBeGreaterThan(4);
  expect(wheelhouses).toBe(ferries);
  expect(flags).toBe(ferries);
  g.dispose(); bank.material.dispose(); day.dispose();
});

it('grounds each waterfront building inland of a continuous lit quay', () => {
  const day = new Day(), bank = oppositeBank(day['way'], day['under'], day['far'], true);
  const g = bank.geometry, at = g.getAttribute('iHarbour'), plot = g.getAttribute('iPlot'), turn = g.getAttribute('iTurn');
  let lamps = 0, beds = 0, piers = 0, least = Infinity;
  const angles: number[] = [];
  for (let i = 0; i < turn.count; i++) {
    const kind = plot.getW(i);
    if (kind <= -2) {
      if (at.getY(i) > 8) lamps++;
      else if (at.getY(i) < 2) {
        const a = Math.atan2(at.getZ(i), at.getX(i)), r = Math.hypot(at.getX(i), at.getZ(i));
        expect(Math.abs(coast(a) - r)).toBeLessThan(10);
        angles.push(a); beds++;
      }
    }
    if (kind < 0) continue;
    piers++;
    for (const dx of [-.5, .5]) for (const dz of [-.5, .5]) {
      const deep = plot.getX(i) * dx, wide = plot.getZ(i) * dz;
      const x = at.getX(i) + deep * turn.getX(i) - wide * turn.getY(i);
      const z = at.getZ(i) + deep * turn.getY(i) + wide * turn.getX(i);
      least = Math.min(least, Math.hypot(x, z) - coast(Math.atan2(z, x)));
    }
  }
  expect(piers).toBeGreaterThan(70);
  expect(least).toBeGreaterThan(7);
  expect(lamps).toBe(beds);
  expect(beds).toBeGreaterThan(90);
  angles.sort((a, b) => a - b);
  angles.push(angles[0]! + 2 * Math.PI);
  for (let i = 1; i < angles.length; i++) expect(angles[i]! - angles[i - 1]!).toBeLessThan(.06);
  g.dispose(); bank.material.dispose(); day.dispose();
});
