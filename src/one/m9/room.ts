// Lady Sung's gaming room (mission 9), the ground floor of the last house before the river stair: low, red, no window, tables along all four sides with their people
// behind them, and a floor in the middle that is kept clear. It is a place of its own for good; the city has its front, its steps and its shutters.
//
// Metres, y up. He comes from +z, between the tables, and looks to -z, where she has her own table.
import * as THREE from 'three/webgpu';
import type { BuildPlace, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { openGames, type GamesName } from '../../look/catalogue/games';
import { Green } from '../../look/green/green';
import { dice } from '../../look/stand/street';
import { Set4 } from '../m4/build';
import { P, type Paint } from '../m4/paints';
import type { Over } from './sung';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, z: number, facing = Math.PI): Mark => ({ at: V(x, 0, z), facing });
const plain = (tint: [number, number, number], more: Partial<Paint> = {}): Paint => ({ scan: 'plain', tint, wet: 0, ...more });
const OVER: readonly Over[] = [{ a: V(-3.2, 0, 0), b: V(-6, 0, 0) }, { a: V(3.2, 0, 0), b: V(6, 0, 0) }];
/** half the clear floor, and half the room; where she stands as it begins and where she sits; the two tables in the middle of the floor; the lamp; the four bowls he lays his answer in */
export const ROOM = {
  hx: 7.2, hz: 4.5, wide: 9.2, deep: 6.9, high: 3.9, at: V(0, 0, -1.4), sits: V(0, 0, -5.55), tables: [-4.6, 4.6], over: OVER, lamp: { at: V(0, 3.8, 0), low: 1.75, yaw: 0.6 }, bowls: [-1.65, -0.55, 0.55, 1.65], cup: V(0, 0.8, -4.72),
} as const;
/** things that hang and move, by name; and its light, that is there from the first picture on */
export const LAMP = 'the lamp over the floor', CLOCK = 'the clock', GLOW = 'the light of the lamp', WICKS = 'the candles on her table';

/** a lamp with an enamel shade on two metres of cord: its origin is where the cord is held */
function lamp(): THREE.Group {
  const g = new THREE.Group(), long = ROOM.lamp.at.y - ROOM.lamp.low, enamel = new THREE.MeshStandardNodeMaterial({ color: 0x1d3a2c, roughness: 0.3, side: THREE.DoubleSide }), white = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(5, 3.4, 1.7) });
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, long, 6).translate(0, -long / 2, 0), new THREE.MeshStandardNodeMaterial({ color: 0x15110e, roughness: 0.9 })), shade = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.34, 0.2, 32, 1, true).translate(0, -long + 0.12, 0), enamel), bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12).translate(0, -long + 0.04, 0), white);
  const light = new THREE.PointLight(0xffc07a, 44, 12, 1.7); light.name = GLOW; light.castShadow = false; light.position.y = -long - 0.05; bulb.name = 'bulb'; g.add(cord, shade, bulb, light); g.name = LAMP; g.position.set(ROOM.lamp.at.x, ROOM.lamp.at.y, ROOM.lamp.at.z); return g;
}
/** the clock over her table */
function clock(): THREE.Group {
  const g = new THREE.Group(), brass = new THREE.MeshStandardNodeMaterial({ color: 0x9c7430, roughness: 0.35, metalness: 0.9 }), face = new THREE.MeshBasicNodeMaterial({ color: 0x8f8266 }), ink = new THREE.MeshStandardNodeMaterial({ color: 0x15110e, roughness: 0.8 });
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 12, 48), brass), new THREE.Mesh(new THREE.CircleGeometry(0.32, 48), face));
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(i % 3 ? 0.012 : 0.022, i % 3 ? 0.035 : 0.055, 0.004), ink), a = (i / 12) * Math.PI * 2; m.position.set(Math.sin(a) * 0.27, Math.cos(a) * 0.27, 0.006); m.rotation.z = -a; g.add(m); }
  const hand = (long: number, w: number, z: number): THREE.Group => { const h = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, long, 0.004).translate(0, long / 2 - 0.03, 0), ink); h.add(m); h.position.z = z; g.add(h); return h; };
  g.userData.hands = [hand(0.18, 0.022, 0.01), hand(0.27, 0.014, 0.016)]; g.name = CLOCK; g.position.set(0, 3.15, -ROOM.deep + 0.03); setClock(g, 30); return g;
}
/** candles on her table, burnt down to three heights. They are lit when the lamps are out */
function wicks(): THREE.Group {
  const g = new THREE.Group(), wax = new THREE.MeshStandardNodeMaterial({ color: 0xd8c8a0, roughness: 0.6 }), fire = new THREE.MeshBasicNodeMaterial({ color: 0x000000 }), { cup } = ROOM; g.name = WICKS;
  for (const [x, z, h] of [[-0.62, 0.05, 0.16], [-0.5, -0.14, 0.09], [0.66, -0.08, 0.13], [2.3, -0.1, 0.15], [-2.4, 0, 0.11]] as const) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, h, 14).translate(cup.x + x, cup.y + h / 2, cup.z + z), wax), f = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8).scale(1, 2.4, 1).translate(cup.x + x, cup.y + h + 0.032, cup.z + z), fire); c.castShadow = true; f.name = 'flame'; g.add(c, f); }
  return g;
}
/** The lamp over the floor and the candles: as every night, or all out, or the candles only. There is one light for both, which hangs in the lamp or stands on her table */
export function lights(scene: THREE.Scene, how: 'lamp' | 'none' | 'candles'): void {
  const cord = scene.getObjectByName(LAMP), glow = scene.getObjectByName(GLOW) as THREE.PointLight | undefined, bulb = cord?.getObjectByName('bulb') as THREE.Mesh | undefined, flame = scene.getObjectByName(WICKS)?.getObjectByName('flame') as THREE.Mesh | undefined; if (!cord || !glow) return;
  const { lamp: l, cup } = ROOM; glow.intensity = how === 'lamp' ? 44 : how === 'candles' ? 9 : 0; if (how === 'candles') glow.position.set(cup.x - 0.35 - cord.position.x, cup.y + 0.55 - cord.position.y, cup.z + 0.35 - cord.position.z); else glow.position.set(0, -(l.at.y - l.low) - 0.05, 0);
  const burns = (o: THREE.Mesh | undefined, r: number, g: number, b: number): void => { if (o) (o.material as THREE.MeshBasicNodeMaterial).color.setRGB(r, g, b); };
  if (how === 'lamp') burns(bulb, 5, 3.4, 1.7); else burns(bulb, 0.05, 0.045, 0.04); if (how === 'candles') burns(flame, 6, 3.4, 1.1); else burns(flame, 0.01, 0.01, 0.01);
}
/** `minutes` after eight */
export function setClock(g: THREE.Object3D | undefined, minutes: number): void { const h = g?.userData.hands as THREE.Object3D[] | undefined; if (!h) return; h[0].rotation.z = -((8 + minutes / 60) / 12) * Math.PI * 2; h[1].rotation.z = -(minutes / 60) * Math.PI * 2; }

export const room: BuildPlace = async () => {
  const s = new Set4(), { shape } = s, r = dice(909), { hx, hz, wide: W, deep: D, high: H } = ROOM;
  const RED: Paint = { scan: 'plaster-pink', tint: [0.62, 0.16, 0.13], wet: 0.1, grime: 0.6 }, FELT = plain([0.03, 0.13, 0.08]), GOLD = plain([0.62, 0.38, 0.1], { metal: 1, wet: 0.6 }), RUG = plain([0.2, 0.03, 0.035]);
  s.floor(-W, W, 0, -D, D, P.planks); shape.box([-hx + 0.9, 0, -hz + 0.9], [hx - 0.9, 0.012, hz - 0.9], RUG); shape.box([-hx + 1.1, 0, -hz + 1.1], [hx - 1.1, 0.014, hz - 1.1], plain([0.42, 0.26, 0.09])); shape.box([-hx + 1.18, 0, -hz + 1.18], [hx - 1.18, 0.016, hz - 1.18], RUG);
  for (const x of [-1, 1]) s.box(Math.min(x * W, x * (W + 0.5)), Math.max(x * W, x * (W + 0.5)), 0, H, -D - 0.5, D + 0.5, RED); s.box(-W, W, 0, H, -D - 0.5, -D, RED); s.box(-W, -1.2, 0, H, D, D + 0.5, RED); s.box(1.2, W, 0, H, D, D + 0.5, RED); s.box(-1.2, 1.2, 2.5, H, D, D + 0.5, RED);
  // the door he came by, its steel shutter down
  s.box(-1.2, 1.2, 0, 2.5, D + 0.2, D + 0.3, P.black); for (let y = 0.12; y < 2.5; y += 0.14) shape.box([-1.2, y, D + 0.17], [1.2, y + 0.05, D + 0.2], P.iron);
  // boards to the height of a table, and the beams that hold the house up
  for (const x of [-1, 1]) shape.box([x * W - 0.04, 0, -D], [x * W + 0.04, 1.05, D], P.wood); shape.box([-W, 0, -D - 0.04], [W, 1.05, -D + 0.04], P.wood); s.box(-W, W, H, H + 0.4, -D, D, P.wood);
  for (let i = -3; i <= 3; i++) shape.box([-W, H - 0.22, i * 2.1 - 0.09], [W, H, i * 2.1 + 0.09], P.wood); for (const x of [-hx, 0, hx]) shape.box([x - 0.08, H - 0.34, -D], [x + 0.08, H - 0.2, D], P.wood);
  for (const x of [-hx - 0.35, hx + 0.35]) for (const z of [-hz - 0.3, hz + 0.3]) s.box(x - 0.15, x + 0.15, 0, H, z - 0.15, z + 0.15, P.red, { bevel: 0.03, clear: true });
  // the long tables round the floor: felt in a wooden edge
  const long = (x0: number, x1: number, z0: number, z1: number): void => {
    s.box(x0, x1, 0, 0.8, z0, z1, P.wood, { unseen: true, clear: true }); shape.box([x0, 0.7, z0], [x1, 0.79, z1], P.wood, { bevel: 0.025 }); shape.box([x0 + 0.05, 0.75, z0 + 0.05], [x1 - 0.05, 0.795, z1 - 0.05], FELT); shape.box([x0 + 0.08, 0.08, z0 + 0.08], [x1 - 0.08, 0.7, z1 - 0.08], P.red);
  };
  // (beside her own there is a way through on either side: she comes out by it)
  for (const [a, b] of [[-hx + 0.2, -2.3], [2.3, hx - 0.2]]) { long(a < 0 ? a : a + 0.9, b < 0 ? b - 0.9 : b, -hz - 0.72, -hz); long(a, b, hz, hz + 0.72); } long(-2.2, 2.2, -hz - 0.62, -hz + 0.1);
  for (const x of [-1, 1]) for (const [a, b] of [[-hz + 0.2, -0.1], [0.1, hz - 0.2]]) long(Math.min(x * hx, x * (hx + 0.7)), Math.max(x * hx, x * (hx + 0.7)), a, b);
  // (beside the door a low wall, and nobody goes out before it is over)
  for (const x of [-2.2, 2.2]) s.box(x - 0.1, x + 0.1, 0, 1, hz, D, P.wood, { clear: true }); s.box(-1.2, 1.2, 0, 2.5, D - 0.02, D + 0.2, P.black, { unseen: true });
  for (const [x, z, w, d] of [[0, -hz + 0.13, 4.4, 0], [-hx, 0, 0, 2 * hz - 0.4], [hx, 0, 0, 2 * hz - 0.4]] as const) shape.tube([[x - w / 2, 0.22, z - d / 2], [x + w / 2, 0.22, z + d / 2]], 0.022, GOLD, 8);
  // the two she goes over: turned legs, a raised edge
  for (const x of ROOM.tables) {
    s.box(x - 0.75, x + 0.75, 0, 0.8, -0.75, 0.75, P.wood, { unseen: true, clear: true }); shape.box([x - 0.75, 0.7, -0.75], [x + 0.75, 0.79, 0.75], P.red, { bevel: 0.03 }); shape.box([x - 0.67, 0.75, -0.67], [x + 0.67, 0.796, 0.67], FELT);
    for (const a of [-0.58, 0.58]) for (const b of [-0.58, 0.58]) { shape.tube([[x + a, 0, b], [x + a, 0.7, b]], 0.05, P.red, 10); shape.tube([[x + a, 0.3, b], [x + a, 0.42, b]], 0.075, P.red, 10, true); }
  }
  // the four bowls, each with its buttons in the wood under it: none, one, two, three
  ROOM.bowls.forEach((x, n) => {
    const z = -hz - 0.02, y = 0.6, f = -hz + 0.1; shape.tube([[x, 0.795, z], [x, 0.85, z]], 0.12, GOLD, 20); shape.tube([[x, 0.795, z], [x, 0.81, z]], 0.11, plain([0.02, 0.015, 0.01]), 20, true);
    for (let i = 0; i < n; i++) { const a = x + (i - (n - 1) / 2) * 0.07; shape.tube([[a, y, f - 0.01], [a, y, f + 0.015]], 0.026, GOLD, 12, true); } if (!n) shape.tube([[x - 0.05, y, f], [x + 0.05, y, f]], 0.008, GOLD, 6);
  });
  // lanterns over the tables, red paper and gold
  for (const [x, z] of [[-6, -5.3], [-3, -5.3], [3, -5.3], [6, -5.3], [-6, 5.3], [-3, 5.3], [3, 5.3], [6, 5.3], [-8, -2.2], [-8, 2.2], [8, -2.2], [8, 2.2]] as const) {
    shape.tube([[x, 2.95, z], [x, H - 0.2, z]], 0.008, P.iron, 5); shape.tube([[x, 2.55, z], [x, 2.9, z]], 0.16, plain([1, 0.3, 0.13], { glow: 0.5 }), 16, true); for (const y of [2.52, 2.9]) shape.tube([[x, y, z], [x, y + 0.04, z]], 0.1, GOLD, 14, true); shape.lamp({ at: [x, 2.45, z], colour: [1, 0.6, 0.32], power: 24, reach: 9, kind: 'lamp' });
  }
  // (from over the floor an even light, so that a face is seen under a hat)
  for (const [x, z] of [[-3.4, -2.2], [3.4, -2.2], [-3.4, 2.4], [3.4, 2.4]] as const) shape.lamp({ at: [x, 3.3, z], colour: [1, 0.72, 0.46], power: 34, reach: 10, kind: 'lamp' });
  const things: THREE.Object3D[] = [lamp(), clock(), wicks()];
  if (typeof document !== 'undefined') try {
    const props = await openGames(), g = new Green(), put = (name: GamesName, x: number, z: number): void => g.at([x, 0.796, z], r() * 360, () => props.put(g, name)), games: readonly GamesName[] = ['coins-heap', 'cards', 'dice-bowl', 'coins-pile', 'coins-few', 'dice-lid', 'coins-heap'], any = (): GamesName => games[Math.floor(r() * games.length)];
    for (const x of ROOM.tables) { put('mahjong', x, 0); put('coins-pile', x + 0.52, 0.4); put('coins-few', x - 0.5, -0.45); }
    for (const z of [-hz - 0.36, hz + 0.36]) for (const side of [-1, 1]) for (let i = 0; i < 6; i++) put(any(), side * ((z < 0 ? 3.5 : 2.7) + i * (z < 0 ? 0.64 : 0.78)), z + (r() - 0.5) * 0.25);
    for (const x of [-hx - 0.35, hx + 0.35]) for (let i = 0; i < 9; i++) put(any(), x + (r() - 0.5) * 0.22, -3.7 + i * 0.92);
    const m = props.mesh(g); m.frustumCulled = false; things.push(m);
  } catch (e) { console.warn('the games on the tables do not come:', e); }
  return {
    look: { shapes: { all: shape }, wet: s.wet }, ground: { solids: s.solids }, solids: s.light, lamps: shape.lamps, things, lights: { faces: 1.1 },
    marks: { start: mark(0, 3.4), floor: mark(0, 1.7), table: mark(0, -3.4), sung: { at: ROOM.at, facing: 0 } }, box: { min: V(-W, -0.5, -D), max: V(W, 2, D) },
  };
};
