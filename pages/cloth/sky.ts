// The other ground of the projector: a beach indoors, with a painted sky, and one lamp as big as a house for a sun. An old film
// has run on that sky all afternoon, and nobody could see it. The lamp comes down on its four chains, and there it is.
// A test ground: not the city's own room, and not a plan of it.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Fn, abs, dot, float, length, max, mix, normalWorldGeometry, normalize, positionWorld, sin, smoothstep, texture, uniform, uv, vec2, vec3 } from '../../src/look/tsl';
import { darkPicture } from '../../src/look/dark';
import { Mirror } from '../../src/look/light/mirror';
import type { V3 } from '../../src/look/parts/shape';
import { Beam, shaft } from '../../src/screens/beam';
import { Card, Channel } from '../../src/screens/channel';
import { FILMS } from '../../src/screens/on';
import { Show } from '../../src/screens/show';
import { button, openLoop, openRenderer, type Loop, type Spot } from '../screens/stage';
import { sitters } from './ground';
import skyUrl from '../../src/screens/art/sky.webp?url';
import supperUrl from '../../src/screens/art/supper.webp?url';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const HIGH = 25, ROUND = 30, SHORE = -3, NOON = 15.5, UNDER = -3.4, LAMP = 2.3, SUN_Z = -24;
/** seconds the wheel takes */
export const SETS = 20;
const spots: Record<string, Spot> = { beach: { eye: [2.6, 1.7, 15.5], yaw: 3, pitch: 13, fov: 66 }, front: { eye: [-7.5, 1.5, 7.2], yaw: -17, pitch: 14, fov: 72 }, water: { eye: [6, 0.8, 1], yaw: 14, pitch: 14, fov: 78 }, lens: { eye: [7.5, 5.2, 17], yaw: 24, pitch: 2, fov: 62 } };

interface With { canvas: HTMLCanvasElement; ask: URLSearchParams; say: HTMLElement; buttons: HTMLElement; links(scene: string, spots: Record<string, Spot>): string; show(stage: Loop, spots: Record<string, Spot>, more: object): void }
export async function openSky({ canvas, ask, say, buttons, links, show }: With): Promise<void> {
  const renderer = await openRenderer(canvas, ask), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.08, 200), load = new THREE.TextureLoader(), without = new Set((ask.get('without') ?? '').split(','));
  const [paint, card] = await Promise.all([load.loadAsync(skyUrl), load.loadAsync(supperUrl)]); for (const t of [paint, card]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; } paint.wrapS = THREE.MirroredRepeatWrapping;
  const channel = new Channel(), player = new Show(); if (FILMS.supper && !ask.has('picture')) { channel.put(player); player.play([FILMS.supper]); } else channel.put(new Card(card));
  const beam = new Beam(channel.picture, { from: [1.5, 4.6, 19], to: [0, 12.6, -ROUND + 0.3], wide: 30, old: 1, bright: 1.5 });

  // the sun: where it hangs, and what is left of its light
  const sunAt = uniform(new THREE.Vector3(0, NOON, SUN_Z)), sun = uniform(new THREE.Color()), glow = uniform(new THREE.Color());
  /** how low it hangs, 0 to 1: the dust in the air glows round a low sun */
  const low = uniform(0);
  /** TSL: its light on a flat face, as from a ball: never sharper than the ball is wide. A shade behind it sends most of it to the beach */
  const lit = (p: N, n: N): N => { const to: N = (sunAt as N).sub(p), d: N = length(to), back: N = smoothstep(-6, 8, p.z.sub((sunAt as N).z)).mul(0.93).add(0.07); return (sun as N).mul(dot(n, to.div(d)).mul(0.8).add(0.2).max(0)).div(d.mul(d).add(60)).mul(back).add((sun as N).mul(0.00115)); };

  // the sky: plaster, painted, bent round the water, and one picture of it across
  const add = (g: THREE.BufferGeometry, m: THREE.Material): THREE.Mesh => { const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; scene.add(mesh); return mesh; };
  const wall = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide }), s: N = uv(), arc = Math.PI * 1.1, plaster = (at: N): N => (texture(paint) as N).sample(at).rgb.mul(0.94);
  wall.colorNode = Fn(() => { const p: N = positionWorld, n: N = normalize(vec3(p.x.negate(), 0, p.z.negate())), seams: N = smoothstep(0.004, 0.0015, abs(s.x.mul(9).fract().sub(0.5))).mul(0.05).oneMinus(), c: N = plaster(vec2(s.x.mul(1.3).sub(0.28), s.y.mul(0.5))).mul(seams); const haze: N = (sun as N).mul(length(p.sub(sunAt as N)).mul(-0.13).exp()).mul(low).mul(0.0009); return c.mul(lit(p, n).add(vec3(0.006, 0.009, 0.015)).add(beam.light(p))).div(Math.PI * 0.32).add(haze); })();
  add(new THREE.CylinderGeometry(ROUND, ROUND, HIGH, 96, 1, true, Math.PI - arc / 2, arc).translate(0, HIGH / 2 - 1, 0), wall);
  const lid = new THREE.MeshBasicNodeMaterial(); lid.colorNode = Fn(() => { const p: N = positionWorld; return vec3(0.17, 0.3, 0.6).mul(lit(p, vec3(0, -1, 0)).mul(0.3).add(vec3(0.003, 0.004, 0.006))).div(Math.PI * 0.32); })(); add(new THREE.PlaneGeometry(90, 90).rotateX(Math.PI / 2).translate(0, HIGH - 1, 0), lid);
  // the hills: a cut-out that stands in the water, with the sun behind it at the end
  const ridge = (z: number, high: number, k: number): THREE.BufferGeometry => { const g = new THREE.PlaneGeometry(58, 1, 160, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) > 0 ? Math.max(0.25, high * (0.55 + 0.28 * Math.sin(x * 0.17 + k) + 0.17 * Math.sin(x * 0.41 + k * 2.3) + 0.05 * Math.sin(x * 1.3 + k)) * Math.min(1, (20.6 - Math.abs(x)) / 9)) : -0.6); } return g.translate(0, 0, z); };
  const hills = (far: boolean): THREE.Material => { const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); m.colorNode = Fn(() => { const p: N = positionWorld, c: N = mix(vec3(...(far ? [0.32, 0.46, 0.56] : [0.16, 0.3, 0.27])), vec3(...(far ? [0.42, 0.55, 0.62] : [0.3, 0.46, 0.4])), smoothstep(0, 3, p.y).mul(0.6).add(sin(p.x.mul(3.1).add(p.y.mul(7))).mul(0.06))); return c.mul(lit(p, vec3(0, 0, 1)).mul(0.55).add(vec3(0.008, 0.011, 0.016)).add(beam.light(p))).div(Math.PI * 0.4); })(); return m; };
  add(ridge(-22.4, 3.1, 0.4), hills(true)); add(ridge(-21.4, 2.1, 2.2), hills(false));

  // the water, and the sand that goes down into it
  const mirror = new Mirror(scene, 0.5); mirror.lay(0); mirror.rain.value = 0;
  const water = new THREE.MeshBasicNodeMaterial(); water.colorNode = Fn(() => { const p: N = positionWorld, lean: N = mirror.ripples(p, float(0.2), float(0)).toVar(), shallow: N = smoothstep(-9, SHORE + 0.5, p.z); return mirror.read(float(0.09), lean.mul(1.4), 0.3).add(mix(vec3(0.02, 0.09, 0.13), vec3(0.16, 0.34, 0.34), shallow).mul(lit(p, vec3(0, 1, 0)).mul(0.9).add(vec3(0.003))).div(Math.PI * 0.5)); })();
  add(new THREE.PlaneGeometry(62, 27.5).rotateX(-Math.PI / 2).translate(0, 0, SHORE - 13.2), water);
  const shoreY = (x: number, z: number): number => { const k = Math.min(1, Math.max(0, (z - SHORE + 0.4 * Math.sin(x * 0.35)) / 5)); return -0.12 + 0.5 * k * k * (3 - 2 * k) + 0.05 * Math.sin(x * 0.9 + z * 0.6) * Math.sin(z * 1.1 - x * 0.3) * k; };
  const sandy = new THREE.PlaneGeometry(64, 36, 150, 90).rotateX(-Math.PI / 2).translate(0, 0, SHORE + 17.4); { const p = sandy.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, shoreY(p.getX(i), p.getZ(i))); sandy.computeVertexNormals(); }
  const real = (hue: V3, rough = 0.95): THREE.MeshStandardNodeMaterial => { const m = new THREE.MeshStandardNodeMaterial({ color: new THREE.Color(...hue), roughness: rough }); m.emissiveNode = Fn(() => { const p: N = positionWorld; return vec3(...hue).mul(beam.light(p).mul(max(normalWorldGeometry.z, 0)).add(vec3(0.012, 0.016, 0.024))).div(Math.PI); })(); return m; };
  const sand = real([0.72, 0.6, 0.44]); sand.colorNode = Fn(() => { const p: N = positionWorld, wet: N = smoothstep(0.1, -0.02, p.y), grain: N = sin(p.x.mul(91)).mul(sin(p.z.mul(83))).mul(0.03).add(1); return vec3(0.74, 0.62, 0.46).mul(grain).mul(wet.mul(0.55).oneMinus()); })(); const beach = add(sandy, sand); beach.receiveShadow = true;

  // forty beds in rows, each with a folded towel, and nobody on them
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0): THREE.BufferGeometry => new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), frame = mergeGeometries([box(0.66, 0.05, 1.35, 0, 0.32, 0.28), box(0.66, 0.05, 0.72, 0, 0.53, -0.68 + 0.02, 0.62), ...[-0.28, 0.28].flatMap((x) => [-0.3, 0.85].map((z) => box(0.045, 0.32, 0.045, x, 0.16, z)))]), towel = box(0.42, 0.1, 0.3, 0, 0.4, 0.55), places: V3[] = [];
  for (let row = 0; row < 4; row++) for (let i = 0; i < 10; i++) { const x = (i - 4.5) * 2.15 + (row % 2) * 0.5; if (row === 0 && i === 4) continue; places.push([x, 0, 3.4 + row * 3.1]); }
  const many = (g: THREE.BufferGeometry, m: THREE.Material): void => { const mesh = new THREE.InstancedMesh(g, m, places.length); places.forEach(([x, , z], i) => mesh.setMatrixAt(i, new THREE.Matrix4().makeRotationY(Math.PI + Math.sin(i * 7.1) * 0.05).setPosition(x, shoreY(x, z), z))); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh); }; many(frame, real([0.82, 0.8, 0.74])); many(towel, real([0.75, 0.22, 0.14]));
  // one man in the front row
  const one = sitters([[-1.08, 0.42, 3.4]], 9); one.castShadow = true; scene.add(one);

  // the lamp itself, its chains, and what of its light falls on real things
  const ball = new THREE.MeshBasicNodeMaterial(); ball.colorNode = glow as N; const lamp = add(new THREE.SphereGeometry(LAMP, 40, 24), ball), chains = [[-1.3, -1.1], [1.3, -1.1], [-1.3, 1.1], [1.3, 1.1]].map(([x, z]) => { const c = add(new THREE.CylinderGeometry(0.05, 0.05, 1, 6).translate(0, 0.5, 0), real([0.05, 0.05, 0.055], 0.5)); c.position.set(x, 0, SUN_Z + z); return c; });
  const spot = new THREE.SpotLight(0xffffff, 1, 0, 0.95, 0.6, 2); spot.position.set(0, NOON, SUN_Z); spot.target.position.set(0, 0, 7); spot.castShadow = true; spot.shadow.mapSize.set(2048, 1024); spot.shadow.camera.near = 6; spot.shadow.camera.far = 60; spot.shadow.bias = -0.0006; spot.shadow.normalBias = 0.03; spot.shadow.radius = 3; scene.add(spot, spot.target);
  const sky = new THREE.HemisphereLight(0x9cc4ff, 0xd8b890, 1); scene.add(sky);
  // what the film gives back to the room
  const film = new THREE.PointLight(0xffffff, 1, 0, 2); film.position.set(0, 9, -17); scene.add(film);
  const rays = shaft(beam, { strength: 0.0032 }); if (!without.has('shaft')) scene.add(rays);
  // the projector on its shelf
  add(mergeGeometries([box(0.5, 0.55, 0.9, 1.5, 4.55, 19.6), box(2.4, 0.1, 1.6, 1.5, 4.2, 19.7), box(0.12, 0.12, 0.3, 1.5, 4.6, 19.08)]), real([0.1, 0.11, 0.11], 0.6));

  let down = Number(ask.get('down') ?? 0), goes = ask.has('down') ? 0 : 1, wait = 2.5; const ramp: [number, V3][] = [[0, [1, 0.94, 0.8]], [0.35, [1, 0.8, 0.45]], [0.62, [1, 0.5, 0.17]], [0.85, [1, 0.24, 0.06]], [1, [0.9, 0.1, 0.02]]], c = new THREE.Color(), d = new THREE.Color();
  const set = (): void => {
    // (the lower it hangs, the less it is fed)
    const y = NOON + (UNDER - NOON) * down, i = Math.max(1, ramp.findIndex(([k]) => k >= down)), [a, p] = ramp[i - 1], [b, q] = ramp[i], k = (down - a) / (b - a); c.setRGB(...p as [number, number, number]).lerp(d.setRGB(...q as [number, number, number]), k); const fed = Math.pow(1 - down, 1.1) * 0.86 + 0.14, shown = Math.max(0, Math.min(1, (y + 2.4) / 5)) ** 1.5 * (down >= 1 ? 0 : 1);
    low.value = Math.min(1, down * 1.4); lamp.position.set(0, y, SUN_Z); (sunAt.value as THREE.Vector3).set(0, y, SUN_Z); (glow.value as THREE.Color).copy(c).multiplyScalar(down >= 1 ? 0 : 3 + 22 * fed); (sun.value as THREE.Color).copy(c).multiplyScalar(2300 * fed * shown);
    spot.position.set(0, Math.max(0.5, y), SUN_Z + 2.4); spot.color.copy(c); spot.intensity = 8000 * fed * shown; sky.intensity = 1.9 * fed * shown; sky.color.setRGB(0.55, 0.72, 1).lerp(c, down * 0.8); chains.forEach((m) => { m.position.y = y + LAMP * 0.7; m.scale.y = HIGH - 1 - y - LAMP * 0.7; });
  }; set();
  const dark = darkPicture(renderer, scene, camera, {}); dark.clear(rays.material as THREE.Material);
  const stage = openLoop({ renderer, scene, camera, ask, spots, draw: () => dark.render() });
  stage.each.push((dt) => { if (goes && (wait -= dt) <= 0) { down = clampTo(down + (goes * dt) / SETS); set(); } mirror.time.value += dt; channel.tick(renderer); beam.tick(renderer, dt); film.color.setRGB(...([0, 1, 2].map((k) => channel.light.reduce((a, v, i) => a + (i % 3 === k ? v / 8 : 0), 0)) as [number, number, number])); film.intensity = 1500; });
  button(buttons, 'Turn the wheel', () => { wait = 0; if (down >= 1) { goes = -1; return 'Let it down'; } if (down <= 0) { goes = 1; return 'Wind it back up'; } goes = -goes; return goes > 0 ? 'Wind it back up' : 'Let it down'; });
  show(stage, spots, { beam, channel, sun: (k: number) => { goes = 0; down = k; set(); }, info: () => ({ draws: renderer.info.render.drawCalls, down, drawn: channel.drawn }) });
  say.innerHTML = `The film has been running all along. ${links('sky', spots)}`; await stage.ready(); document.body.dataset.ready = 'yes';
}
const clampTo = (v: number): number => Math.max(0, Math.min(1, v));
