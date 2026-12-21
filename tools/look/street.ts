// The proof runs the normal PlaceLook, including its sun, bake, shadow maps,
// wet-ground pass, kit batch and post chain. Only the neighbouring blocks are
// reduced here. Use the normal game for input, Rapier and full-city costs.
import * as THREE from 'three/webgpu';
import type { Tier } from '../../src/render/tier';
import type { PlaceInput, PlacePart } from '../../src/look/place';
import { PlaceLook } from '../../src/look/placed';
import { STREET, STREET_ID, COVERED_ROAD } from '../../src/look/street-plan';
import { M } from '../../src/metrics';
import { FOV_TALL, FOV_WIDE } from '../../src/actors/camera';

export const ELEVATION = 250;
const Y = ELEVATION, Z = STREET.centre;
export const STREET_WALK = {
  start: [-104, Z] as [number, number],
  floors: [[STREET.start, STREET.left, STREET.end, STREET.right], ...COVERED_ROAD.shops.filter(s => !s.y).map(s =>
    [s.x - s.width / 2, Math.min(s.wall, s.wall - s.depth * s.out), s.x + s.width / 2, Math.max(s.wall, s.wall - s.depth * s.out)])] as [number, number, number, number][],
  solids: COVERED_ROAD.boxes.filter(b => b.y - b.hy < 1.7 && b.y + b.hy > 0.1 && b.kind !== 'stair')
    .map(b => [b.x - b.hx, b.z - b.hz, b.x + b.hx, b.z + b.hz]) as [number, number, number, number][],
  marks: [[-104, Z, Math.PI / 2]] as [number, number, number][],
};

/** The normal camera at rest, arm fully out at the actual start. */
export function streetCameras(tall: boolean, stack = false) {
  const pitch = -4 * Math.PI / 180, arm = (tall ? M.boomTall : M.boomWide) * (1 - pitch * 0.28);
  const z = Z + (tall ? M.shoulderTall : M.shoulderWide), hub = tall ? M.pivotTall : M.pivotWide;
  const cam = (id: string, p: number[], t: number[], fov = 58, fovTall = 78) =>
    ({ id, group: 'street', pos: [p[0], p[1] + Y, p[2]], look: [t[0], t[1] + Y, t[2]], fov, fovTall });
  return [
    cam('street', [-104 - Math.cos(pitch) * arm, hub - Math.sin(pitch) * arm, z], [-104, hub, z], FOV_WIDE, FOV_TALL),
    cam('street-tilt', [-108.7, 1.28, -28.15], [-89.2, 5.85, -28.85], 55, 84),
    cam('street-shops', [-107.8, 1.55, -27.72], [-101.75, 2.37, -33.5], 60, 80),
    cam('street-pan', [-101.2, 1.58, -30.5], [-104, 1.33, -34.1], 59, 76),
    cam('street-cook', [-105.95, 1.69, -35.2], [-102, 1.65, -29.5], 62),
    cam('street-stairs', [-103.7, 1.7, -28.2], [-93.7, 3.65, -26.1]),
    cam('street-train', [-95.4, 5.15, -25.4], [-82, 9.45, -28.1]),
    cam('street-towel', [-95.4, 5.15, -25.4], [-91.74, 9.57, -31.55], 34, 49),
    cam('street-rail', [-88.4, 8.06, -28.9], [-103.3, 2.9, -31.3], 60),
    cam('street-laundry', [-104.35, 5.16, -31.5], [-96.5, 3.5, -25.7]),
    cam('street-goods', [-94.8, 1.8, -27.3], [-85.7, 2.4, -31.9]),
    cam('street-bend', [-81.2, 1.65, -28], [-51, 2.9, -28.5]),
    cam('street-back', [-67.4, 1.65, -28.7], [-98, 4.9, -28.5]),
    cam('street-high', [-101.2, 1.5, -28.4], [-98, 28, -27.9], 78, 92),
    ...(stack ? [
      cam('street-square', [-53, 1.72, -28.5], [-18, 4, -28.5]),
      cam('street-yard', [-83, 1.72, -40.2], [-83, 2.8, -56]),
      cam('street-switch', [-51.2, -6.25, -39], [-48.5, -5.65, -46]),
      cam('street-notices', [-45, -6.45, -44.53], [-45.6, -6.54, -46.02], 56, 71),
      cam('street-kerb', [-82.75, 0.78, -54.58], [-85, 0.45, -55.93], 54),
      cam('street-yard-corner', [-85.41, 1.56, -50.31], [-91.78, 2.4, -55.91], 55),
      cam('street-drain', [-76.9, 0.93, -54.8], [-74.93, 0.27, -55.8], 45),
      cam('street-extractor', [-87.1, 2.31, -53.51], [-85.18, 3.35, -55.8], 44),
      cam('street-treads', [-15, 1.47, -34.52], [-10.9, 2.55, -42]),
      cam('street-station', [11, 6.72, 39], [48, 8, 39]),
      cam('street-market', [-93, 6.72, 14], [-58, 8, 14]),
      cam('street-steps', [-94, 1.72, 80], [-67, 3, 80]),
      cam('street-ward', [42, -28.28, -11.5], [42, -27, -51]),
      cam('street-vein', [-60, -42.28, 14], [-13, -41, 14]),
    ] : []),
  ];
}

export async function streetStand(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, tier: Tier, q: URLSearchParams) {
  const sun = new THREE.DirectionalLight(), fill = new THREE.HemisphereLight(), sunFrom = new THREE.Vector3();
  sun.shadow.mapSize.setScalar(tier.shadowMap);
  scene.add(sun, sun.target, fill);
  const road: PlaceInput = { id: STREET_ID, parts: [{ shade: 'floor', x: -82, y: Y - 0.25, z: Z, hx: 30, hy: 0.25, hz: 4.5 }] };
  const parts: PlacePart[] = [
    { shade: 'floor', x: -27, y: Y - 0.25, z: -26, hx: 25, hy: 0.25, hz: 16 },
    { shade: 'floor', x: -117, y: Y - 0.25, z: Z, hx: 5, hy: 0.25, hz: 4.5 },
  ];
  const at = { x: -104, y: Y, z: Z };
  const proof: PlaceInput = { parts, walls: [
    { face: { along: 'z', at: -2, out: -1 }, u: [-42, -10], y0: Y, rows: Array(16).fill('CWPBwXGTLS') },
    { face: { along: 'z', at: -122, out: 1 }, u: [-38, -19], y0: Y, rows: Array(10).fill('tLPCSG') },
  ] };
  const builds = q.get('stack') === '1' ? new (await import('../../src/ground/stack')).StackCity().drawBuilds() : [road, proof];
  const hero = q.get('hero') !== '0' && !q.get('cast');
  const place = await PlaceLook.create({
    renderer, tier, builds, at, body: hero,
    view: { sun, fill, sunFrom, camera, scene, onRender: null, onPose: null,
      setBody(body) { if (body) scene.add(body); } },
  });
  if (q.get('haze') === '0') place.look.day.haze.value = 0;
  const cast = q.get('cast') ? (await import('./cast')).streetCast(place, scene, q, Y) : null;
  return {
    place, cast,
    frame(t: number) {
      place.follow(camera.position);
      cast?.frame(t);
      place.body?.update(1 / 60, { pos: at, facing: Math.PI / 2, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' });
      place.frame(t);
    },
  };
}
