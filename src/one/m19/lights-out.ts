// Mission 19, step 6, "Lights out" (missions/m16-m20.md, M19): he goes back through the market. The fishmonger looks at the lamp over his tank for a while, and turns
// it off. Then the noodle woman. Then the whole row, each one by its owner. Last is the sign he broke in mission 1: the boy who minds it can't reach the switch, and
// Tao does it with the end of his sheath. Nobody says a word.
//
// A lamp has a strength of its own (light.ts, `level`); what only glows, a bulb or a shade, hangs on the power of the place, and that is kept in cells of 5.4 m
// (power.ts). So the market goes out cell by cell, and every lamp with the cell it hangs in. The cells are the city's; who stands where is told in the market's metres.
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game, Lens } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { GangRole } from '../../hero/gang';
import type { HeroState } from '../../hero/state';
import { M } from '../../metrics';
import { power } from '../../zone/city/now';
import { flat, once } from '../m2/talks';
import { PUBLIC } from '../m4/folk';
import type { Goes } from '../plain';
import { shot, Standing } from '../standing';
import { Doorway } from '../m3/where';
import { folkOf, marketIn, SEATS } from './market';

/** the first circuit of those that no district takes (zone/city/streets.ts counts up from 1) */ const CIRCUIT = 200;
const PI = Math.PI, V = (x: number, y: number, z: number): Vec => ({ x, y, z }), CELL = 5.4;
export const OUT = {
  /** where he comes back in, the post with the switch, how high that is, and where one stands to reach it */ comes: V(4.9, 0, 11.2), post: V(1.35, 0, -2.75), high: 2.42, stands: V(1.3, 0, -1.95), near: 1.3,
  /** the fishmonger looks at his lamp so long, the noodle woman comes so long after him, and then he may go (s) */ looks: 2.6, noodles: 4.7, free: 6.4, /** the others, one after the other (s) */ each: 1.15,
  /** the noodle woman, at her counter */ cook: V(3.55, 0, 4.75), /** the sheath is up, it clicks, and so long one stands in the dark (s) */ lifts: 0.55, click: 0.75, over: 4.4,
} as const;
type Cell = readonly [x: number, z: number];
/** the cell something hangs in */
export const cellAt = (x: number, z: number): Cell => [Math.floor(x / CELL), Math.floor(z / CELL)];
const same = (a: Cell, b: Cell): boolean => a[0] === b[0] && a[1] === b[1];
/** the order in which the cells go out: the tank's, the noodle woman's, the rest from where he comes in, and last the sign's */
export function order(cells: readonly Cell[], door = new Doorway()): Cell[] {
  const cell = (x: number, z: number): Cell => { const p = door.to(x, 0, z); return cellAt(p.x, p.z); }, from = door.to(SEATS.fong.x, 0, SEATS.fong.z), TANK = cell(SEATS.tank.at.x, SEATS.tank.at.z), NOODLES = cell(OUT.cook.x, 4.29), SIGN = cell(-0.4, -4.7);
  const all = cells.filter((c, i) => cells.findIndex((o) => same(c, o)) === i), far = (c: Cell): number => Math.hypot((c[0] + 0.5) * CELL - from.x, (c[1] + 0.5) * CELL - from.z), rest = all.filter((c) => ![TANK, NOODLES, SIGN].some((o) => same(c, o))).sort((a, b) => far(a) - far(b));
  return [TANK, NOODLES, ...rest, SIGN];
}

/** what of the page's light this needs, and a test has not got */
interface Air { light: { lamps: readonly { readonly at: readonly [number, number, number] }[]; level(lamp: number, much: number, grids?: boolean): void }; power: { joins(d: { id: string; streets: { circuit: number; lo: [number, number, number]; hi: [number, number, number] }[] }): void; leaves(id: string): void; turn(id: string, on: boolean, seconds?: number): void } }
const BOY: GangRole = { seed: 1981, params: { sex: 0, age: 9, height: 1.26, build: -0.4, muscle: 0, skin: 0.42 }, outfit: { ...PUBLIC[1]!.outfit, coat: { ...PUBLIC[1]!.outfit.coat, col: [0.13, 0.16, 0.2], trim: [0.08, 0.09, 0.1] }, hat: null, hair: { col: [0.014, 0.012, 0.012], style: 'short' } } };

class Row implements Extra {
  readonly boy: Standing; readonly cook: Standing; cells: Cell[]; private readonly post = new THREE.Group(); private readonly knob: THREE.Mesh; private readonly air: Air | null; private readonly door: Doorway; out = 0; pressed = 0;
  constructor(private readonly game: Game) {
    const { post } = OUT, put = (role: GangRole, x: number, z: number, facing: number): Standing => { const s = new Standing(game.scene, role, { x, z, facing }); game.light.edge?.on(s.body.group); s.hide(true); return s; }; this.boy = put(BOY, post.x - 0.32, post.z + 0.28, PI - 0.5); this.cook = put({ ...PUBLIC[5]!, seed: 1982 }, OUT.cook.x, OUT.cook.z, 0.5);
    const iron = new THREE.MeshStandardNodeMaterial({ color: 0x33302c, roughness: 0.6, metalness: 0.5 }), red = new THREE.MeshStandardNodeMaterial({ color: 0x9a1d14, roughness: 0.5 }), add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number): THREE.Mesh => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; this.post.add(o); return o; };
    add(new THREE.CylinderGeometry(0.035, 0.045, 2.9, 12), iron, 0, 1.45, 0); add(new THREE.BoxGeometry(0.2, 0.26, 0.09), iron, 0, OUT.high, 0.07); add(new THREE.CylinderGeometry(0.012, 0.012, 1.6, 6).rotateZ(PI / 2 - 0.35), iron, -0.75, 2.75, -0.3); this.knob = add(new THREE.CylinderGeometry(0.028, 0.034, 0.05, 16).rotateX(PI / 2), red, 0, OUT.high, 0.135); this.post.position.set(post.x, 0, post.z); this.post.name = 'the switch of the sign'; game.scene.add(this.post);
    const air = (game.light as unknown as { air?: Partial<Air> }).air; this.air = air?.light?.lamps && air.power ? (air as Air) : null; this.door = marketIn.get(game) ?? new Doorway(); this.cells = []; game.extras.add(this);
  }
  /** the lamps of this hall, by their number in the list. (The city's has those of every district that is near: a list that changes, so it is asked anew) */
  private lamps(): { i: number; cell: Cell }[] { const { at } = this.door; return (this.air?.light.lamps ?? []).flatMap((l, i) => { const p = this.door.from({ x: l.at[0], y: l.at[1], z: l.at[2] }); return at.y === 0 || (Math.abs(p.x - 1) < 12 && Math.abs(p.z - 4.4) < 12 && p.y > -1 && p.y < 8) ? [{ i, cell: cellAt(l.at[0], l.at[2]) }] : []; }); }
  /** so many cells are dark, from the first on; the sign is the last of them */
  dark(n: number): void {
    const { air, cells, game } = this; while (this.out < n && this.out < cells.length) { const c = cells[this.out]!, last = this.out === cells.length - 1; game.sound(last ? 'blackout_down' : 'dry_fire', this.door.from({ x: (c[0] + 0.5) * CELL, y: this.door.at.y + 1.8, z: (c[1] + 0.5) * CELL })); if (air) { for (const l of this.lamps()) if (last || same(l.cell, c)) air.light.level(l.i, 0, true); this.goes(this.out); if (last) this.whole(false, 0.3); } this.out++; }
  }
  /** one cell's glow. (Each is a district by itself, so that it can go alone) */
  private goes(i: number): void { const c = this.cells[i]!, id = `m19/market ${i}`; this.air?.power.joins({ id, streets: [{ circuit: CIRCUIT + i, lo: [c[0] * CELL + 0.1, this.door.at.y - 0.4, c[1] * CELL + 0.1], hi: [(c[0] + 1) * CELL - 0.1, this.door.at.y + (this.door.at.y ? 7 : 12), (c[1] + 1) * CELL - 0.1] }] }); this.air?.power.turn(id, false, 0.45); }
  /** before the first lamp goes: all as it was */
  lit(): void { const { air, cells, door } = this; if (this.out && air) { cells.forEach((_, i) => { air.power.leaves(`m19/market ${i}`); }); for (const l of this.lamps()) air.light.level(l.i, 1, true); this.whole(true, 0); } this.out = 0; this.cells = order(this.lamps().map((l) => l.cell), door); }
  /** everything that hangs on this place's power at once: the whole page's, or in the city the district's */
  private whole(on: boolean, secs: number): void { if (this.door.at.y) power('night-market', on, secs); else this.air?.power.turn('all', on, secs); }
  get all(): Standing[] { return [this.boy, this.cook]; }
  tick(dt: number): void { for (const s of this.all) s.tick(dt); }
  draw(dt: number): void { this.knob.position.z = 0.135 - 0.028 * this.pressed; for (const s of this.all) s.draw(dt); }
  stop(): void { for (const s of this.all) s.stop(); this.game.scene.remove(this.post); }
}
const rowOf = once((game: Game) => new Row(game));

/** the market burns again, and nobody of these three stands in it */
export const relit = (game: Game): void => { const row = rowOf(game); row.lit(); for (const s of row.all) s.hide(true); };
export const lightsOut: Beat = ({ game }) => {
  const row = rowOf(game), folk = folkOf(game), { fish, fong } = folk, { hero } = game; row.lit(); const n = row.cells.length; folk.over(); fong.hide(true); game.put({ at: OUT.comes, facing: PI }); let t = 0, press = -1, clicked = false, left = false;
  for (const s of row.all) s.hide(false); fish.put(SEATS.fish.x, SEATS.fish.z, 0); fish.st.contact = undefined; const lamp = V(SEATS.tank.at.x + 0.1, 2.55, SEATS.tank.at.z), post = V(OUT.post.x, OUT.high, OUT.post.z + 0.12); row.boy.looks = () => (press >= 0 ? V(-0.4, 0.4, -4.7) : flat(hero.pos, row.boy.pos) < 4.5 ? hero.pos : V(post.x, 0.9, post.z));
  /** all but the sign: nobody is hurried, and whoever runs finds the last of them still at it */ const row1 = (): number => Math.min(n - 1, 2 + Math.max(0, Math.floor((t - OUT.free) / OUT.each))), ready = (): boolean => row.out >= n - 1, near = (): boolean => ready() && press < 0 && flat(hero.pos, OUT.stands) < OUT.near;
  const playing: Goes = {
    get hands() { return t < OUT.free || press >= 0 ? 'none' as const : 'walk' as const; }, get to() { return t < OUT.free || press >= 0 ? null : V(OUT.stands.x, 0, OUT.stands.z); }, use: () => (near() ? { at: post, word: 'Switch the sign off', press() { press = 0; } } : null), skip() { if (t < OUT.free) t = OUT.free; else { row.dark(n); left = true; } },
    tick(dt) {
      t += dt; fish.looks = () => (t < OUT.looks ? V(lamp.x, 1.2, lamp.z) : hero.pos); row.cook.looks = () => (t < OUT.noodles ? V(4.6, 1.5, 4.9) : hero.pos);
      // (he reaches up for it, and lets his arm sink in the dark)
      const up = Math.min(1, Math.max(0, (t - 1.5) / 0.7)) * Math.min(1, Math.max(0, (OUT.looks + 0.7 - t) / 0.6)); fish.st.contact = up > 0 ? { weight: up, right: { x: lamp.x - 0.05, y: 1.95, z: lamp.z - 0.35, curl: 0.6 } } : undefined; const u2 = Math.min(1, Math.max(0, (t - OUT.looks - 0.9) / 0.6)) * Math.min(1, Math.max(0, (OUT.noodles + 0.7 - t) / 0.6)); row.cook.st.contact = u2 > 0 ? { weight: u2, right: { x: OUT.cook.x + 0.42, y: 1.78, z: OUT.cook.z + 0.35, curl: 0.6 } } : undefined;
      const reach = press < 0 ? 0.5 + 0.5 * Math.sin(t * 2.1) : 0; row.boy.st.contact = press < 0 ? { weight: 1, right: { x: post.x - 0.03, y: 1.52 + 0.12 * reach, z: post.z + 0.02, curl: 0.1 } } : undefined; row.dark(t < OUT.looks ? 0 : t < OUT.noodles ? 1 : t < OUT.free ? 2 : clicked ? n : row1());
      if (press >= 0) { press += dt; const to = Math.atan2(post.x - hero.pos.x, post.z - hero.pos.z), off = Math.atan2(Math.sin(to - hero.facing), Math.cos(to - hero.facing)); hero.facing += Math.sign(off) * Math.min(Math.abs(off), 6 * dt); row.pressed = press > OUT.lifts && press < OUT.click + 0.25 ? 1 : 0; if (!clicked && press > OUT.click) { clicked = true; game.sound('lever', post); row.dark(n); } }
      return left || press > OUT.over ? 'done' : 'on';
    },
    /** his left hand lifts the sheath to the switch */
    body(): HeroState | null {
      if (press < 0 || press > 2.4) return null; const k = Math.min(1, press / OUT.lifts) * Math.min(1, Math.max(0, (2.2 - press) / 0.6)), e = k * k * (3 - 2 * k), { pos, facing } = hero; return { pos: { x: pos.x, y: pos.y - M.bodySkin, z: pos.z }, facing, vel: V(0, 0, 0), grounded: true, mode: 'move', armed: false, action: null, blow: null, clip: null, lookAt: post, contact: { weight: e, left: { x: pos.x + (post.x - pos.x) * 0.45, y: 1.45 + 0.35 * e, z: pos.z + (post.z - pos.z) * 0.45, curl: 0.9 } } };
    },
    lens(): Lens | null {
      const a = game.camera.aspect; if (t < OUT.looks + 0.7) return shot(V(5.1, 1.5, 4.9), V(SEATS.fish.x, 1.62, SEATS.fish.z + 0.3), 40, a); if (t < OUT.free) return shot(V(2, 1.6, 2.4), V(OUT.cook.x + 0.3, 1.55, OUT.cook.z), 42, a);
      return press >= 0 ? shot(V(3.6, 1.55, -0.55), V(0.75, 1.35, -3.3), 46, a) : null;
    },
    stop() { fish.st.contact = undefined; },
  };
  return Object.assign(playing, { row });
};
