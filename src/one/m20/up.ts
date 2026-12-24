// Mission 20: the flat roof over the New Tower. It is the roof of a year ago (src/one/roof), in the rain, and it is there twice:
//
//   top    a bulb over the switch-house door is still on. Across from the stair stand the four towers, and below them the hole in the cliff with Mr Tse's small sun
//   dark   the last lamp is out, for the rest of the night. What light there is comes from the next valley, past the company's line, and it never drops
//
// She stands before the lit valley (-x), and he before the dark (+x), all night long.
import * as THREE from 'three/webgpu';
import type { BuildPlace, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Piece } from '../../look/towers/clothe';
import { ROOF, roof } from '../roof/roof';
import { block, dice, hueOf } from '../roof/town';
import { hillside, type Hill } from './hill';
import { WEATHER } from './stairs';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), { house: H, lever: L } = ROOF;
export const UP = {
  /** how deep the rain stands on it (m) */ water: 0.02, /** the paper on the back wall of the switch house: its middle, and half its width and height (m) */ paper: { x: H.x1 - 0.2, y: 1.52, z: H.door.z, w: 0.62, h: 0.4 },
  /** the hook with the second sword, on the front, beside the lever */ hook: V(H.x0 - 0.07, 1.62, L.z + 0.95), /** the small sun: where the hole in the cliff is */ sun: V(-26, -34, -168),
} as const;
export interface Top { hill: Hill; sun: { power: number; warm: number }; paper: THREE.Mesh | null; /** how much of the city has light again, from below: 0 none, 1 all of it */ dawn: number; /** lamps that burn up there in place of its own, in the roof's metres; null: its own */ lends?: readonly { at: Vec; colour: readonly [number, number, number]; power: number }[] | null; /** the stair and the nine on it are to be seen as well */ stairs?(yes: boolean): void; /** the three places the city answers from (answers.ts): one of them is there, or none */ answers?(which: Answers | null): void; /** where the small sun and the four towers are, if not where the old level had them: from where the lens looks at each, how it moves (m/s), what it looks at, and how wide */ views?: Readonly<Record<'sun' | 'towers', { eye: Vec; goes: number; look: Vec; fov: number }>> }
export type Answers = 'handles' | 'quay' | 'market';
const made = new Map<string, Top>();
export const topOf = (id: string): Top => { const t = made.get(id); if (!t) throw new Error(`${id} is not the tower's roof`); return t; };
/** what the beats up there mean by it: in the city that is the city (city.ts) */ export const setsTop = (id: string, t: Top): void => { made.set(id, t); };

/** the next cities: slope over slope beyond the edge of this valley, and nobody has switched anything off there */
function beyond(): Piece[] {
  const all: Piece[] = [], die = dice(23); for (let row = 0; row < 9; row++) for (let z = -330 + 14 * die(); z < 330;) { const w = 7 + 7 * die(), r = 310 + row * 34 + 14 * die(), high = -34 + row * 13 + 22 * die(), mid = z + w; z += 2 * w + 2 + 5 * die(); all.push(block(-r - 14, -r, -141, high, mid - w, mid + w, hueOf(die))); }
  return all;
}
/** ruled, with a thin upright line for every second: the top line falls off a cliff, the bottom one climbs over two of them, and then there is a stain */
export function paper(): THREE.Mesh {
  const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = 1240; c.height = 800; g.fillStyle = '#d9cda9'; g.fillRect(0, 0, 1240, 800); const step = 78, fall = 5 * step + 60; g.lineWidth = 2; g.strokeStyle = 'rgba(70,52,30,.34)';
  for (let x = 60; x < 1240; x += step) { g.beginPath(); g.moveTo(x, 20); g.lineTo(x, 780); g.stroke(); } g.strokeStyle = 'rgba(70,52,30,.16)'; for (let y = 60; y < 800; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(1240, y); g.stroke(); } g.fillStyle = '#2a2118';
  g.font = '700 40px "PingFang TC", "Noto Sans CJK TC", sans-serif'; g.fillText('風力發電', 26, 58); g.fillText('第一發電站', 26, 458); g.font = '600 25px sans-serif'; g.fillText('POWER TO THE CITY, FROM THE ENGINES', 212, 54); g.fillText('POWER TO THE CITY, FROM THE FIRST STATION', 250, 454);
  g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = '#1d2a55'; g.beginPath(); g.moveTo(0, 150); for (let x = 0; x <= fall; x += 13) g.lineTo(x, 150 + 7 * Math.sin(x * 0.21) + 4 * Math.sin(x * 0.67)); g.lineTo(fall + 12, 366); g.lineTo(1240, 368); g.stroke(); g.strokeStyle = '#7a1c14'; g.beginPath(); g.moveTo(0, 742); g.lineTo(fall + 6, 742); for (let k = 0; k <= 20; k++) g.lineTo(fall + 6 + (k / 20) * 2.06 * step, 742 - 150 * (k / 20) ** 1.7); g.stroke();
  // (a year old, and brown)
  g.fillStyle = 'rgba(74,36,20,.86)'; for (const [x, y, r] of [[fall + 226, 590, 62], [fall + 262, 640, 74], [fall + 310, 560, 38], [fall + 200, 690, 30], [fall + 372, 676, 21], [fall + 402, 520, 11], [fall + 176, 520, 9], [fall + 440, 610, 7]] as const) { g.beginPath(); g.ellipse(x, y, r, r * 0.86, 0.4, 0, 7); g.fill(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const { x, y, z, w, h } = UP.paper, m = new THREE.Mesh(new THREE.PlaneGeometry(2 * w, 2 * h), new THREE.MeshStandardNodeMaterial({ map, roughness: 0.9, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.05 })); m.position.set(x, y, z); m.rotation.y = -Math.PI / 2; m.name = 'the paper'; return m;
}
/** where on the paper that is (0 to 1 across, 0 to 1 up), for a finger */
export const onPaper = (u: number, v: number): Vec => ({ x: UP.paper.x - 0.03, y: UP.paper.y - UP.paper.h + 2 * UP.paper.h * v, z: UP.paper.z - UP.paper.w + 2 * UP.paper.w * u });

const mark = (x: number, z: number, facing: number): Mark => ({ at: V(x, 0.02, z), facing }), EAST = Math.PI / 2;
export const TOP_MARKS: Readonly<Record<string, Mark>> = { lamp: mark(H.x0 - 0.9, H.door.z + 0.9, EAST), inside: mark(H.x1 - 1.25, H.door.z, EAST), begins: mark(3.4, 0, -EAST), hers: mark(-1.6, 0, EAST) };
/** its white light, that sets and goes red */ export const sunColour = ((): ((warm: number, into: THREE.Color) => THREE.Color) => { const white = new THREE.Color(1, 0.97, 0.9), low = new THREE.Color(1, 0.55, 0.12), red = new THREE.Color(0.9, 0.12, 0.03); return (warm, into) => (warm < 0.5 ? into.lerpColors(white, low, warm * 2) : into.lerpColors(low, red, warm * 2 - 1)); })();
export const top = (id: 'top' | 'dark'): BuildPlace => (drift) => {
  const lit = id === 'top', built = roof({ clock: WEATHER.clock, water: UP.water, upper: [0.5, 0], lower: [0, 0], candles: 0, lamps: lit ? 1 : 0, open: true, beyond: beyond(), lights: WEATHER, marks: TOP_MARKS }, id)(drift) as Awaited<ReturnType<BuildPlace>> & { things: THREE.Object3D[]; lamps: object[]; draw?(dt: number): void };
  const seen = typeof document !== 'undefined', hill = hillside(V(0, 0, 0)), sun = { power: 1, warm: 0 }, own: Top = { hill, sun, paper: null, dawn: 0 }; made.set(id, own); hill.lit.gone.value = 1.1; if (!lit) { for (const t of hill.towers) t.gone.value = 1.1; sun.power = 0; }
  // (its light on them: not a lamp of the house, so nothing turns it off)
  for (const z of [-7, 0, 7]) built.lamps.push({ at: [-15.5, 5.5, z], colour: [1, 0.66, 0.36], power: lit ? 26 : 46, reach: 30, kind: 'lamp' }); if (!seen) return built;
  /* (whole storeys down: town.ts) */ for (const t of hill.things) { t.position.set(0, -33, 0); t.rotation.y = EAST; }
  const glare = new THREE.MeshBasicNodeMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), hot = new THREE.MeshBasicNodeMaterial({ color: 0xffffff }), hole = new THREE.Mesh(new THREE.CircleGeometry(9, 40), hot), beam = new THREE.Mesh(new THREE.ConeGeometry(46, 130, 40, 1, true).translate(0, -65, 0).rotateX(-Math.PI / 2), glare); hole.position.set(UP.sun.x, UP.sun.y, UP.sun.z); beam.position.copy(hole.position); hole.name = 'the small sun'; beam.name = 'its light across the rain'; beam.frustumCulled = false; glare.side = THREE.DoubleSide;
  const now = new THREE.Color(), clock = built.things.find((t) => t.name === 'the company clock'); if (clock) clock.visible = false; const sheet = (own.paper = paper()), was = built.draw?.bind(built);
  built.things.push(...hill.things, hole, beam, sheet);
  built.draw = (dt: number): void => { was?.(dt); const { power, warm } = sun; sunColour(warm, now); hot.color.copy(now).multiplyScalar(4 * power); glare.color.copy(now).multiplyScalar(0.05 * power); hole.visible = beam.visible = power > 0.002; };
  return built;
};
