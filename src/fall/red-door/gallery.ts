// Mission 6, C8, shot 6: from the Drum's gallery across the valley the last six floors of the Red Door go straight down inside their own dust, and the houses
// on each side stand. A recording: the real sum and the real bodies made it once (second-fall.bin), so it is the same on every device and costs no physics.
//
//   const fall = await galleryFall({ phone });     // loadable ahead: nothing is in a scene yet
//   scene.add(fall.group);                         // in the city's own metres (y 0 is 250 m): hide everything else, this has its own sky, light and haze
//   fall.begin();                                  // 0.8 s before the cut: posts one and two crack, then three and four, then the walls
//   fall.tick(1 / 60); fall.frame(dt);             // the lens is fall.lens
//   fall.stop();                                   // takes it out and frees all of it
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { mx_noise_float, normalWorld, texture, uniform } from 'three/tsl';
import { cameraPosition, exp, float, mix, positionGeometry, positionWorld, smoothstep, vec3 } from '../../look/tsl';
import { rockSheets } from '../../look/green/cliff';
import { hourAt, toSun } from '../../look/light/hours';
import { packedSize, towersOf, type Packed } from '../../look/towers/mesh';
import { falling, type Air } from '../../look/towers/paint';
import { Dressed, Dust } from '../dressed';
import { passage, steps, type Mound } from '../mound';
import { Replay, type Take } from '../replay';
import { homes } from './homes';
import gap from './over-gap.bin?url';
import bin from './second-fall.bin?url';

type N = any;
interface Vec { x: number; y: number; z: number }
/** what tools have put into second-fall.bin: the recording, the drawn city as the gallery sees it (look/towers/mesh.ts, Packed), its ground in tenths of a metre, and the heap */
export interface Baked extends Scene { take: Take; mound: Mound }
interface Scene { packs: Omit<Packed, 'bytes' | 'from'>[]; towers: string; land: { x0: number; z0: number; step: number; nx: number; nz: number; h: string } }
export interface GalleryFall { readonly group: THREE.Group; readonly lens: { eye: Vec; aim: Vec; look: { yaw: number; pitch: number }; fov: number }; /** 0.8 s before the cut */ begin(): void; tick(dt: number): void; frame(dt: number): void; /** seconds since the cut */ readonly at: number; readonly over: boolean; stop(): void }

/** the house: its middle and turn in the city, and the height of the street before it */
export const HOUSE = { x: 172.6662, z: 38.8649, turn: (132.8125 * Math.PI) / 180, street: -58 };
/** `u` along the front, `v` into the hill (m) */
export const spot = (u: number, v: number): { x: number; z: number } => { const c = Math.cos(HOUSE.turn), s = Math.sin(HOUSE.turn); return { x: HOUSE.x + u * c + v * s, z: HOUSE.z - u * s + v * c }; };
const CUT = 0.8, bytesOf = (text: string): ArrayBuffer => { const t = atob(text), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b.buffer; };

export async function galleryFall({ phone = false, clock = 18.25 }: { phone?: boolean; clock?: number } = {}): Promise<GalleryFall> {
  const [baked, sheets] = await Promise.all([unzipped<Baked>(bin), rockSheets()]);
  const group = new THREE.Group(), away: (() => void)[] = [], lit = evening(clock), { air, far } = lit, g = ground(baked.land); group.name = 'the Red Door from the gallery'; group.add(lit.sky);
  group.add(city(baked, air, far), cliff(baked.land, g, air, far, sheets));
  // the terrace before the house, and beyond it whatever the hill does
  const street = (x: number, z: number): number => { const dx = x - HOUSE.x, dz = z - HOUSE.z, c = Math.cos(HOUSE.turn), s = Math.sin(HOUSE.turn), u = dx * c - dz * s, v = dx * s + dz * c; return u > -21 && u < 21 && v < 9 && v > -19 + (u + 16) * 0.2 ? HOUSE.street : g(x, z); };
  const replay = new Replay('block', baked.take, { mound: baked.mound, way: [...steps(baked.mound), ...passage(baked.mound)] }), { skins, hung } = homes({ pieces: baked.take.pieces, pc: baked.take.pc }, replay.stood, HOUSE, HOUSE.turn), row = spot(0, -14);
  const house = new Dressed('block', replay.stood, skins, hung, { air, far, much: phone ? 0.45 : 1, ground: street, lamps: { x: row.x, y: HOUSE.street + 3, z: row.z } }, replay); group.add(house.group);
  let t = 0, rest = 0, on = false, veiled = false, more = 0; house.without(baked.take.gone); replay.begin(); house.tick(); house.frame(20); house.ready(baked.mound, [...steps(baked.mound), ...passage(baked.mound)]); // (20 s: the dust of what lies there already is long gone)
 
  away.push(() => house.dispose(), () => { for (const m of Object.values(sheets)) (m as THREE.Texture).dispose(); });
  return {
    group, lens: lensOf({ ...spot(-50, -59.8), y: -52.3 }, { ...spot(-2, -7), y: -33 }, 50), get at() { return t - CUT; }, get over() { return replay.over; }, begin() { on = true; },
    tick(dt) { if (!on) return; t += dt; if (!veiled && t >= CUT) { veiled = true; house.veil(-46, -8, phone ? 190 : 290, 14); }
      // (what lands heaviest, 4 to 6.5 s after the cut, throws up more: behind it the last pieces settle)
      for (const s = t - CUT; s > 4 && s < 6.5 && more < (s - 4) * (phone ? 24 : 40); more++) house.veil(-52, -38, 1, 9);
      for (rest += dt; rest > 1 / 120; rest -= 1 / 60) { replay.tick(); house.tick(); } }, frame(dt) { if (on) house.frame(dt); },
    stop() { on = false; for (const f of away.splice(0)) f(); free(group); },
  };
}

/** C7, shot 2: from the street, looking up at the whole house. At the seam between the old floors and the new everything above drops half a metre, and every window of floor 7
 *  bursts, then every one of floor 8. begin() at the cut, 3 s. The same recording's house, before anything has happened to it */
export async function seamBursts({ phone = false, clock = 18.25 }: { phone?: boolean; clock?: number } = {}): Promise<GalleryFall> {
  const [baked, sheets] = await Promise.all([unzipped<Baked>(bin), rockSheets()]), { air, far, sky } = evening(clock), group = new THREE.Group(), g = ground(baked.land), stood = new Replay('block', baked.take).stood, { skins, hung } = homes({ pieces: baked.take.pieces, pc: baked.take.pc }, stood, HOUSE, HOUSE.turn), row = spot(0, -14); group.name = 'the seam bursts';
  const idle = { onBody() {}, onMove() {}, onClear() {}, onGone() {}, onMound() {} }, house = new Dressed('block', stood, skins, hung, { air, far, much: phone ? 0.5 : 1, ground: (x, z) => Math.min(g(x, z), HOUSE.street), lamps: { x: row.x, y: HOUSE.street + 3, z: row.z } }, idle); group.add(sky, city(baked, air, far), cliff(baked.land, g, air, far, sheets), house.group); house.frame(0); house.ready();
  // (the seam is the floor of storey 7; the windows go one after the other from the low house's side to the tower's, first on that floor, then on the next)
  const SEAM = -38.13, STOREY = 2.74, DROPS = 0.3, FLOORS = [0.42, 1.25] as const, RUNS = 0.45, across = (x: number, z: number): number => (x - HOUSE.x) * Math.cos(HOUSE.turn) - (z - HOUSE.z) * Math.sin(HOUSE.turn); let t = 0, on = false, fell = 0; const done = new Set<number>();
  return {
    group, lens: lensOf({ ...spot(-6, -24), y: -56.2 }, { ...spot(-1, -6.5), y: -36.2 }, 42), get at() { return t; }, get over() { return t > 3; }, begin() { on = true; }, frame(dt) { if (on) house.frame(dt); },
    tick(dt) { if (!on) return; t += dt; const by = Math.min(0.5, 4.9 * Math.max(0, t - DROPS) ** 2); if (by > fell) { if (!fell) house.crack(SEAM); fell = by; house.settle(SEAM, by); } FLOORS.forEach((from, i) => { const k = (t - from) / RUNS; if (k < 0 || done.has(i)) return; if (k >= 1) done.add(i); house.shatter(SEAM + i * STOREY - 0.6, SEAM + (i + 1) * STOREY - 0.6, (x, z) => across(x, z) > 13 - 27 * k); }); },
    stop() { on = false; house.dispose(); for (const m of Object.values(sheets)) (m as THREE.Texture).dispose(); free(group); },
  };
}

/** Shot 8: from the rim above, looking out over the gap. Where the roof was there is only air and dust that rises, and past it stands the New Tower with all its lights on.
 *  Nothing falls any more: `frame(dt)` moves the dust, `stop()` takes it out and frees it. In the same coordinates, and with the same light, as the fall */
export async function overTheGap({ phone = false, clock = 18.25 }: { phone?: boolean; clock?: number } = {}): Promise<Pick<GalleryFall, 'group' | 'lens' | 'frame' | 'stop'>> {
  const [baked, sheets] = await Promise.all([unzipped<Scene>(gap), rockSheets()]), { air, far, sky } = evening(clock), group = new THREE.Group(), l = spot(0, -14), dust = new Dust({ air, far, much: 1, ground: () => -40, lamps: { x: l.x, y: HOUSE.street + 3, z: l.z } }, phone ? 60 : 110, 0.1, 1.6); group.name = 'over the gap'; group.add(sky, city(baked, air, far), cliff(baked.land, ground(baked.land), air, far, sheets), dust.sprite);
  for (let i = 0; i < (phone ? 60 : 110); i++) { const c = spot(-17 + 32 * Math.random(), -9 + 15 * Math.random()); dust.puff(c.x, -34 + 30 * Math.random() ** 1.7, c.z, 4 + 5 * Math.random(), 0.8, 1.6, 0.4, 40); } dust.frame(1);
  return { group, lens: lensOf({ ...spot(-2, 10.4), y: 2.8 }, { ...spot(-30, -107), y: 15 }, 62), frame: (dt) => dust.frame(dt), stop() { dust.dispose(); for (const m of Object.values(sheets)) (m as THREE.Texture).dispose(); free(group); } };
}

async function unzipped<T>(url: string): Promise<T> { const answer = await fetch(url); if (!answer.ok || !answer.body) throw new Error(`the fall of the Red Door answered ${answer.status}`); return new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).json() as Promise<T>; }
function city(b: Scene, air: Air, far: (c: N) => N): THREE.Mesh { const bytes = bytesOf(b.towers); let from = 0; return towersOf(b.packs.map((p): Packed => { const at = from; from += packedSize(p.n); return { ...p, bytes, from: at }; }), { air, place: (at, own) => own.add(at.xyz), far }); }
function lensOf(eye: Vec, aim: Vec, fov: number): GalleryFall['lens'] { const dx = aim.x - eye.x, dy = aim.y - eye.y, dz = aim.z - eye.z; return { eye, aim, look: { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }, fov }; }
function free(group: THREE.Group): void { group.removeFromParent(); group.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); (m.material as THREE.Material).dispose(); }); }

/** the light of the hour on the houses, its sky, and the haze before everything: all in one, so that nothing outside is needed. (look/terrace/city.ts airAt, with the last sun lying as low as the seam between the old floors and the new) */
export function evening(clock: number): { air: Air; far: (c: N) => N; sky: THREE.Mesh } {
  const h = hourAt(clock), k = 2 / Math.PI, v3 = (c: readonly number[], m: number): N => uniform(new THREE.Vector3(c[0]! * m, c[1]! * m, c[2]! * m)), V = (c: readonly number[], m: number): N => vec3(c[0]! * m, c[1]! * m, c[2]! * m), way = toSun(h);
  const air: Air = { lit: uniform(0.5), power: uniform(0.8), sky: v3(h.sky, k), ground: v3(h.sun, 0.11 * k), sun: v3(h.sun, k), way: v3(way, 1), rim: uniform(-44) };
  const sky = (dir: N): N => { const up: N = dir.y.max(0), sun: N = dir.dot(vec3(way[0], way[1], way[2])).max(0); return mix(V(h.skyline, 0.5), V(h.zenith, 0.9), smoothstep(0, 0.55, up.sqrt().mul(0.8))).add(V(h.glow, 0.22).mul(sun.pow(5))).add(V(h.glow, 0.5).mul(sun.pow(60))); };
  const far = (c: N): N => { const to: N = (positionWorld as N).sub(cameraPosition), l: N = to.length(), dir: N = to.div(l), mist: N = float(1).sub(exp(l.sub(45).max(0).mul(-1 / 260))); return mix(c, sky(vec3(dir.x, dir.y.max(0.03), dir.z)).mul(0.62), mist.mul(0.86)); };
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false, depthWrite: false, depthTest: false }), dir: N = (positionWorld as N).sub(cameraPosition).normalize(), at: N = vec3(dir.x, 0, dir.z).div(dir.y.add(0.25)), cloud: N = smoothstep(0.05, 0.6, (mx_noise_float(at.mul(3).add(vec3(0, 3, 0))) as N).add((mx_noise_float(at.mul(8).add(vec3(0, 7, 0))) as N).mul(0.45)));
  m.positionNode = (positionGeometry as N).add(cameraPosition); m.colorNode = sky(dir).add(V(h.glow, 0.16).mul(cloud).mul(smoothstep(0, 0.2, dir.y))); const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 20), m); dome.frustumCulled = false; dome.renderOrder = -10; return { air, far, sky: dome };
}

/** how high the ground of the drawn city lies */
function ground(l: Baked['land']): (x: number, z: number) => number { const h = new Int16Array(bytesOf(l.h)); return (x, z) => { const fx = Math.max(0, Math.min(l.nx - 1.001, (x - l.x0) / l.step)), fz = Math.max(0, Math.min(l.nz - 1.001, (z - l.z0) / l.step)), i = Math.floor(fx), k = Math.floor(fz), a = fx - i, b = fz - k, at = (p: number, q: number): number => h[q * l.nx + p]! / 10; return (at(i, k) * (1 - a) + at(i + 1, k) * a) * (1 - b) + (at(i, k + 1) * (1 - a) + at(i + 1, k + 1) * a) * b; }; }
/** the hill behind the houses: the kit's painted rock from three sides, layers that stand out, and green on what lies flat */
function cliff(l: Baked['land'], high: (x: number, z: number) => number, air: Air, far: (c: N) => N, { paint, form }: { paint: THREE.Texture; form: THREE.Texture }): THREE.Mesh {
  const p = new Float32Array(l.nx * l.nz * 3), ix: number[] = []; for (let k = 0; k < l.nz; k++) for (let i = 0; i < l.nx; i++) { const x = l.x0 + i * l.step, z = l.z0 + k * l.step, a = k * l.nx + i; p.set([x, high(x, z), z], a * 3); if (i < l.nx - 1 && k < l.nz - 1) ix.push(a, a + l.nx, a + 1, a + 1, a + l.nx, a + l.nx + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }), w: N = positionWorld, n: N = (normalWorld as N).normalize(), k0: N = n.abs().pow(4), k: N = k0.div(k0.x.add(k0.y).add(k0.z)), wall = (t: THREE.Texture, size: number): N => { const s = 1 / size; return (texture(t, w.zy.mul(s)) as N).rgb.mul(k.x).add((texture(t, w.xy.mul(s)) as N).rgb.mul(k.z)).add((texture(t, w.xz.mul(s)) as N).rgb.mul(k.y)); };
  const big: N = mx_noise_float(vec3(w.x.mul(0.05), w.y.mul(0.035), w.z.mul(0.05))) as N, ledge: N = mx_noise_float(vec3(w.x.mul(0.06), w.y.mul(0.42), w.z.mul(0.06))) as N, rock: N = mix(wall(paint, 14), wall(paint, 37), 0.45), shape: N = mix(wall(form, 14), wall(form, 37), 0.5).sub(0.5), green: N = smoothstep(0.25, 0.6, n.y.mul(0.8).add(ledge.mul(0.7)).add(big.mul(0.5))), leaf: N = (mx_noise_float(w.mul(1.7)) as N).mul(0.5).add((mx_noise_float(w.mul(4.5)) as N).mul(0.4)).add(0.6).max(0.12), bent: N = n.add(vec3(shape.x, ledge.mul(0.5), shape.y).mul(1.1)).normalize();
  m.colorNode = far(mix(rock.mul(big.mul(0.4).add(0.62)), vec3(0.06, 0.12, 0.04).mul(leaf), green).mul(falling(air, bent, w.y))); const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.name = 'the hill'; return mesh;
}
