// The city's haze lies over all that stands in it. The towers kit leaves it off, for the rides have one of their own, and a material may (`fog: false`): both are listed here with their reason,
// and a new one is red until it either takes the haze (src/look/towers/hazed.ts) or stands in the list. (25 December 2026: West Market's own towers stood black before a hazy hill.)
import { globSync, readFileSync } from 'node:fs';
import { expect, test, vi } from 'vitest';
import * as THREE from 'three/webgpu';
import { cameraPosition, normalWorld, output, positionWorld, vec4 } from 'three/tsl';
import { above } from '../../src/districts/west-market/above';
import { TOWERS } from '../../src/districts/porters-row/plan';
import list from '../../src/districts/station-road/towers.json';
import { behind } from '../../src/look/towers/behind';

/** the shader's own text, without a graphics chip, under a haze that can be told by its number */
function written(mesh: THREE.Mesh): string {
  const canvas = { width: 8, height: 8, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => null } as unknown as HTMLCanvasElement, r = new THREE.WebGPURenderer({ canvas }) as unknown as Record<string, any>;
  r.hasFeature = () => true; r._bindings = undefined; const camera = new THREE.PerspectiveCamera(), scene = new THREE.Scene(); scene.add(mesh); const b = r.backend.createNodeBuilder(mesh, r); b.scene = scene; b.camera = camera; b.material = mesh.material; b.context.material = mesh.material;
  b.lightsNode = r.lighting.getNode(scene, camera); b.environmentNode = null; b.fogNode = vec4(output.rgb.mul(.4242).add(positionWorld.sub(cameraPosition).length().mul(.01)).add(normalWorld.y.mul(.01)), 1); b.clippingContext = null; b.build(); return b.fragmentShader as string;
}
const all = (things: readonly THREE.Object3D[]): THREE.Mesh[] => { const out: THREE.Mesh[] = []; for (const t of things) t.traverse((o) => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh); }); return out; };

test('the towers over West Market and Porters\' Row, and the houses behind the stairs, lie in the haze', async () => {
  vi.stubGlobal('document', {}); vi.stubGlobal('fetch', async () => new Response(readFileSync('src/districts/station-road/towers.bin')));
  try {
    const things = { 'West Market': await above(), "Porters' Row": await above(18.6, TOWERS, "Porters' Row"), 'Station Road': await behind('towers.bin', list as unknown as Parameters<typeof behind<'awake' | 'asleep'>>[1], { awake: [.75, 1], asleep: [.12, .5] }, 19, 1.6) };
    const without = all(await behind('towers.bin', list as unknown as Parameters<typeof behind<'awake' | 'asleep'>>[1], { awake: [.75, 1], asleep: [.12, .5] }, 19, 1.6, false)); expect(without.length).toBeGreaterThan(0); for (const m of without) expect(written(m)).not.toContain('0.4242');
    for (const [name, those] of Object.entries(things)) {
      const meshes = all(those); expect(meshes.length, name).toBeGreaterThan(0);
      for (const m of meshes) { const text = written(m); expect((m.material as THREE.Material & { fog: boolean }).fog, name).toBe(true); expect(text, `${name}: ${m.name}`).toContain('0.4242'); /* (a chip passes 16 values from the corners to a dot, and no more) */ expect(text.split('fn main')[1]!.split('{')[0]!.split('@location').length - 1, `${name}: ${m.name}`).toBeLessThanOrEqual(16); }
    }
  } finally { vi.unstubAllGlobals(); }
}, 60_000);

/** how often in that file, and why. Walls, roofs and floors have no place here */
const LISTED: Readonly<Record<string, readonly [n: number, why: string]>> = {
  'pages/city/dome.ts': [1, 'the sky supplies the far end of the haze and already includes atmospheric scattering'],
  'src/districts/boat-yards/fire.ts': [2, 'fire and its sparks'],
  'src/districts/casting-floor/flow.ts': [1, 'molten iron'],
  'src/districts/cloud-gardens/kitchen.ts': [1, 'the black round a room, with the city not drawn'],
  'src/districts/dragon-gate/sky-lights.ts': [1, 'additive sparks of burning stars, with the powder behind them in the haze'],
  'src/districts/drowned-market/glass-eels.ts': [1, 'eels that shine'],
  'src/districts/drowned-market/pool.ts': [1, 'water: black, with lamps lying in it; it reckons what one sees in it itself'],
  'src/districts/drowned-market/tanks.ts': [1, 'lit tanks'],
  'src/districts/floating-market/water.ts': [1, 'water, as in the Drowned Market'],
  'src/districts/kitchen-line/shine.ts': [1, 'shine on a floor'],
  'src/districts/lantern-hoist/sky-lanterns.ts': [1, 'burning lanterns'],
  'src/districts/painters-yard/living-sea.ts': [1, 'a painting that shines'],
  'src/districts/river-bank/rafts.ts': [3, 'fires and rings on the water'],
  'src/districts/round-tower/light.ts': [1, 'shafts of light'],
  'src/districts/shadow-yard/sheet.ts': [2, 'a sheet lit from behind, and the shadow on it'],
  'src/districts/sign-yard/phoenix-light.ts': [1, 'light'],
  'src/districts/slag-heap/pour.ts': [3, 'molten slag'],
  'src/districts/sparrow-town/rivets.ts': [1, 'glowing rivets'],
  'src/districts/sparrow-town/sparks.ts': [1, 'sparks'],
  'src/districts/sunken-court/burst.ts': [1, 'spray in a fight'],
  'src/districts/tower-bridge/moths.ts': [1, 'moths, a hand long, seen near by'],
  'src/districts/west-market/above.ts': [1, 'no haze of its own: it takes that of the city (hazed.ts)'],
  'src/districts/wire-bridge/bulbs.ts': [1, 'bulbs, meant to be seen from afar'],
  'src/districts/yard-stair/iron-flower.ts': [2, 'molten iron'],
  'src/drains/above.ts': [1, 'the light over a grating in a room under the ground'],
  'src/look/day.ts': [5, 'what it reckons for itself, never drawn'],
  'src/look/fx.ts': [4, 'sparks, leaves and strokes of a fight'],
  'src/look/light/canopy-spray.ts': [1, 'drops from the parasol, lit with the rain just above it'],
  'src/look/light/harbour.ts': [1, 'the opposite bank takes the haze at its true range before fitting under the far plane'],
  'src/look/light/kowloon/mountains.ts': [1, 'the survey uses the channel atmosphere at its real distance and elevation before projection to the far plane'],
  'src/look/light/rain.ts': [1, 'rain'],
  'src/look/ringwater.ts': [1, 'water, as in the Drowned Market'],
  'src/look/stand/neighbours.ts': [1, 'the test ground'],
  'src/look/terrace/city.ts': [1, 'the ground of a mission, no part of the city'],
  'src/look/towers/behind.ts': [1, 'no haze of its own: it takes that of the city (hazed.ts)'],
  'src/look/towers/hang.ts': [1, 'the kit: whoever uses it says so'],
  'src/look/towers/mesh.ts': [1, 'the kit: whoever uses it says so'],
  'src/look/water.ts': [1, 'water in a room'],
  'src/moving/airs.ts': [1, 'steam, drips and sparks'],
  'src/moving/pools.ts': [1, 'light on a wall'],
  'src/yard/bits.ts': [1, 'spray and small flames'],
  'src/yard/fire.ts': [1, 'fire'],
  'src/zone/haul-view.ts': [1, 'the light over what fell'],
  'src/zone/open/explore.ts': [1, 'the light over a find'],
  'src/zone/open/rooms.ts': [1, 'the black round a room'],
  'src/zone/rooms/story-room.ts': [1, 'the black round a room'],
};
test('whatever else in the city stands without the haze is listed, with its reason', () => {
  const found: Record<string, number> = {}; for (const f of globSync('{src/{districts,zone,look,moving,yard,drains},pages/city}/**/*.ts')) { const code = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''), n = [...code.matchAll(/\bfog: false|\.fog = false|\bfar: \(?c\)? => c\b/g)].length; if (n) found[f] = n; }
  expect(found).toEqual(Object.fromEntries(Object.entries(LISTED).map(([f, [n]]) => [f, n])));
});
