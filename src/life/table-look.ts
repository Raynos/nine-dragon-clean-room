// A table where people play for coins: stools, a lamp over it, a dealer with a cup, and two who play. He sits on the fourth side. Under the cup are three
// dice, or a heap of beads that is drawn off four at a time.
import { Afar } from '../one/afar';
import { turn } from '../core/breath';
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../pages/one/types';
import type { Vec } from '../core/hook';
import type { Solid } from '../core/place';
import { ends } from '../draw/ends';
import type { BaseId } from '../game/items';
import type { GangRole } from '../hero/gang';
import type { Outfit, RGB } from '../hero/garments';
import { block } from '../kit/grey';
import { Worn } from '../faces/worn';
import { openGames, type GamesName } from '../look/catalogue/games';
import { finer, good, RANK } from '../look/finer';
import { Green } from '../look/green/green';
import type { Lamp } from '../look/parts/shape';
import { headed, Standing } from '../one/standing';
import { partsOf } from '../yard/parts';
import type { Rival } from './cards';

/** how high its top is, and the stools */
export const TOP = 0.763, STOOL = 0.441;
/** Where a table stands. Its own directions: he sits on its +x side and the dealer across from him; `turn` (rad) turns that as three.js turns things.
 *  `hangs`: how high up the lamp's wire is tied (m over the floor) */
export interface TableAt { id: string; at: Vec; turn: number; hangs: number }
export type Kind = 'dice' | 'beads' | 'cards';
/** A table of a place (Ground.tables). `hat`: what the dealer wears on his head, for whoever empties the table */
export interface Gambling { spot: TableAt; game: Kind; name: string; word: string; hat: BaseId; /** at cards: how whoever sits across plays (cards.ts) */ rival?: Rival }
/** the lamp: its top, and how high it is itself */
const LAMP = 2.42, SHADE = 0.6, FAR = 0.86;
/** m from him to the table: from further off its people sit still, and nobody reckons them. `HEADS`: s they go on after their heads have come, for a head is on only when it has been drawn */
const ASLEEP = 32, HEADS = 8, /** and from here on they put their finished heads on: 5 pixels high, so nobody sees it happen */ HEADED = 45;
/** from its own directions to the place's */
export const placed = (t: TableAt, x: number, y: number, z: number): Vec => ({ x: t.at.x + x * Math.cos(t.turn) + z * Math.sin(t.turn), y: t.at.y + y, z: t.at.z - x * Math.sin(t.turn) + z * Math.cos(t.turn) });
/** his stool */
export const seatOf = (t: TableAt): { at: Vec; facing: number } => ({ at: placed(t, FAR, 0, 0), facing: t.turn - Math.PI / 2 });
export const tableLamp = (t: TableAt): Lamp => { const l = placed(t, 0.05, LAMP - SHADE - 0.06, 0); return { at: [l.x, l.y, l.z], colour: [1, 0.66, 0.34], power: 26, reach: 5, kind: 'lamp' }; };
const DIE = 0.05, BEAD = 0.0085, /** the cup is drawn so much larger than the painter's: dice that can be read from the stool go under it */ CUP = 1.55;
/** what one runs into there: the table, and whoever sits at it. (His own stool he may stand on: he sits down there) */
export const tableSolids = (t: TableAt): Solid[] => [[0, 0, 0.54, TOP], ...FOLK.map((f) => [f.x, f.z, 0.2, 1.25])].map(([x, z, half, high]) => { const p = placed(t, x!, 0, z!); return block(p.x - half!, p.x + half!, p.y, p.y + high!, p.z - half!, p.z + half!); });

const dark: RGB = [0.014, 0.012, 0.012], grey: RGB = [0.2, 0.2, 0.21], legs: RGB = [0.04, 0.045, 0.06];
const plain = (coat: RGB, hair: Outfit['hair']): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem: 0.62, flare: 0.06, sleeve: 1.6, sash: null, belt: null }, trousers: legs, boots: { col: [0.04, 0.03, 0.025], top: 1.2, sole: 0.016 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, gourd: false, hair } as unknown as Outfit);
interface Sits { role: GangRole; head: string; x: number; z: number; facing: number }
const FOLK: readonly Sits[] = [
  { role: { seed: 131, params: { height: 1.7, build: 0.35, muscle: 0, sex: 0, age: 52, skin: 0.42 }, outfit: plain([0.05, 0.02, 0.022], { col: grey, style: 'short' }) }, head: 'ho', x: -FAR, z: 0, facing: Math.PI / 2 },
  { role: { seed: 137, params: { height: 1.74, build: 0.1, muscle: 0.5, sex: 0, age: 40, skin: 0.5 }, outfit: plain([0.07, 0.09, 0.1], { col: dark, style: 'short' }) }, head: 'porter', x: -0.05, z: -FAR, facing: 0 },
  { role: { seed: 143, params: { height: 1.58, build: 0.2, muscle: -0.1, sex: 1, age: 58, skin: 0.4 }, outfit: plain([0.13, 0.05, 0.06], { col: grey, style: 'bun' }) }, head: 'tea-seller', x: 0.05, z: FAR, facing: Math.PI },
];

/** the six faces of a die beside each other in one picture, in the order of FACES: a red one and four, as they are here, the others black */
function pips(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 96 * 6; c.height = 96; const g = c.getContext('2d')!; g.fillStyle = '#efe6cf'; g.fillRect(0, 0, 96 * 6, 96);
  const at: Record<number, [number, number][]> = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [0, 2], [2, 0], [2, 2]], 5: [[0, 0], [0, 2], [2, 0], [2, 2], [1, 1]], 6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]] };
  FACES.forEach((n, i) => { g.fillStyle = n === 1 || n === 4 ? '#b3201a' : '#16110f'; for (const [x, y] of at[n]!) { g.beginPath(); g.arc(96 * i + 24 + x * 24, 24 + y * 24, n === 1 ? 15 : 9, 0, Math.PI * 2); g.fill(); } }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** which way up a die lies with that number on top: BoxGeometry's faces are +x −x +y −y +z −z, and here they carry 3 4 1 6 2 5 */
const FACES = [3, 4, 1, 6, 2, 5] as const, UP: Readonly<Record<number, readonly [number, number]>> = { 1: [0, 0], 6: [Math.PI, 0], 2: [-Math.PI / 2, 0], 5: [Math.PI / 2, 0], 3: [0, Math.PI / 2], 4: [0, -Math.PI / 2] };
/** all of a die with one material: six of them made 18 draws of three dice, as many as a district */
function die(): THREE.BufferGeometry { const g = new THREE.BoxGeometry(DIE, DIE, DIE), { uv } = g.attributes; for (let v = 0; v < uv!.count; v++) uv!.setX(v, (Math.floor(v / 4) + uv!.getX(v)) / 6); g.clearGroups(); return g; }
const LIE = [[-0.045, -0.03, 0.4], [0.05, -0.02, -0.7], [0.0, 0.055, 1.3]] as const;

/** the most beads in a heap, and how long it takes to draw them off (s) */
const HEAP = 84, COUNT = 3.2;
export class TableLook implements Extra {
  readonly group = new THREE.Group(); private readonly folk: Standing[] = []; private readonly dice: THREE.InstancedMesh; private readonly cup = new THREE.Group(); private readonly stakes: THREE.Object3D[] = [];
  /** 0: the cup stands over the dice; 1: it is off, beside them */ lifted = 1; /** 0 to 1, how hard it is shaken */ shaken = 0; private t = 0; private raised = 1; /** s until its people may sleep */ private wakes = HEADS; private heads: Promise<void> | null = null; private over = false; private readonly afar: Afar;
  /** he sits there: the others look at the cup, and at him between rounds */ played = false;
  /** at cards: where the dealer's right hand is, in the table's own directions; null: on the cloth before him */ hand: Vec | null = null;
  private readonly beads: THREE.InstancedMesh; private heap = 0; private drawn = 0;
  private constructor(private readonly game: Game, readonly spot: TableAt, private readonly kind: Kind) {
    this.afar = new Afar(game); const { group } = this; group.name = `a table with ${kind}`; group.position.set(spot.at.x, spot.at.y, spot.at.z); group.rotation.y = spot.turn;
    this.dice = new THREE.InstancedMesh(die(), new THREE.MeshStandardNodeMaterial({ map: pips(), roughness: 0.35 }), LIE.length); this.dice.castShadow = true; this.dice.visible = kind === 'dice'; group.add(this.dice);
    group.add(this.cup);
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.155, 0.018, 36), new THREE.MeshStandardNodeMaterial({ color: 0x541712, roughness: 0.4 })); tray.position.set(0, TOP + 0.009, 0); tray.receiveShadow = true; tray.visible = this.cup.visible = kind !== 'cards'; group.add(tray);
    // the beads: white buttons, as many as a heap may have
    this.beads = new THREE.InstancedMesh(new THREE.SphereGeometry(BEAD, 10, 7), new THREE.MeshStandardNodeMaterial({ color: 0xe9e2cf, roughness: 0.3 }), HEAP); this.beads.frustumCulled = false; this.beads.castShadow = true; this.beads.visible = kind === 'beads'; group.add(this.beads);
    // the lamp hangs from what is over it
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, spot.hangs - LAMP, 5), new THREE.MeshStandardNodeMaterial({ color: 0x0c0b0b })); wire.position.set(0.05, (spot.hangs + LAMP) / 2, 0); group.add(wire);
    this.shows([2, 5, 4]); this.counts(52);
  }
  static async open(game: Game, spot: TableAt, kind: Kind): Promise<TableLook> {
    const look = new TableLook(game, spot, kind), /* (their heads come from the workers meanwhile: made here, they kept the page still for half a second) */ [props, heads] = await Promise.all([openGames(), Promise.all(FOLK.map((f) => partsOf(f.role, 'npc', true).catch(() => undefined)))]), one = (put: (add: (name: GamesName, x: number, y: number, z: number, turn?: number) => void) => void): THREE.Mesh => { const g = new Green(); put((name, x, y, z, turn = 0) => g.at([x, y, z], turn, () => { props.put(g, name); })); return props.mesh(g); };
    look.group.add(one((add) => {
      add('dice-table', 0, 0, 0); for (const f of FOLK) add('low-stool', f.x, 0, f.z); add('low-stool', FAR, 0, 0); add('table-lamp', 0.05, LAMP, 0);
      // (what lies before each of them)
      add('coins-pile', -0.36, TOP, 0.17, 30); add('coins-few', -0.4, TOP, 0.28, 80); add('coins-few', 0.18, TOP, -0.37); add('coins-pile', -0.16, TOP, 0.37, 95);
    }));
    const lid = one((add) => add('dice-lid', 0, 0, 0)); lid.scale.setScalar(CUP); look.cup.add(lid);
    for (const name of ['coins-few', 'coins-pile', 'coins-heap'] as const) { const m = one((add) => add(name, 0, 0, 0)); m.position.set(0.36, TOP, 0.12); m.visible = false; look.stakes.push(m); look.group.add(m); }
    game.scene.add(look.group);
    for (const [i, f] of FOLK.entries()) {
      const parts = heads[i], s = (await Standing.making(game.scene, f.role, { ...placed(spot, f.x, 0, f.z), facing: f.facing + spot.turn }, parts ? { parts } : {}))(); s.st.mode = 'sit'; s.st.seat = STOOL; look.folk.push(s);
    }
    /* (he starts 62 m off, and their heads were 1.9 MB before his first picture) */ if (look.off < HEADED) void look.wears(); else finer(RANK.near, () => Promise.all(FOLK.map((f) => Worn.files(f.head))), () => Promise.resolve());
    look.folk[0]!.looks = () => (look.played && look.raised > 0.7 ? game.hero.pos : look.low()); look.folk[1]!.looks = () => look.low(); look.folk[2]!.looks = () => (look.played && look.raised > 0.7 ? { ...game.hero.pos, y: spot.at.y - 0.4 } : look.low());
    game.extras.add(look); return look;
  }
  /** (a Standing looks 1.5 m over the point it is given) */
  private low(): Vec { return placed(this.spot, 0, TOP - 1.5, 0); }
  shows(n: readonly number[]): void { const m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1); LIE.forEach(([x, z, turn], i) => { const [rx, rz] = UP[n[i]!]!; this.dice.setMatrixAt(i, m.compose(new THREE.Vector3(x, TOP + 0.018 + DIE / 2, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz))), one)); }); this.dice.instanceMatrix.needsUpdate = true; this.dice.computeBoundingSphere(); }
  /** so many beads lie in a heap under the cup */
  counts(n: number): void { this.heap = n; this.drawn = 0; }
  /** the dealer draws them off by fours; true once only the last few lie there. `dt` s more of it */
  draws(dt: number): boolean { this.drawn += dt; return this.drawn >= COUNT; }
  private lay(): void {
    // (a heap first; then rows of four, away to the dealer's left, and what is left stays before him)
    const m = new THREE.Matrix4(), rows = Math.ceil(this.heap / 4), k = Math.min(1, this.drawn / COUNT) * (rows + 0.6), left = this.heap % 4 || 4;
    for (let i = 0; i < HEAP; i++) {
      if (i >= this.heap) { this.beads.setMatrixAt(i, m.makeScale(0, 0, 0)); continue; }
      const row = Math.floor(i / 4), last = row === rows - 1, u = Math.max(0, Math.min(1, (k - row) / 1)), e = u * u * (3 - 2 * u), a = i * 2.39996, r = 0.0083 * Math.sqrt(this.heap - i), h = Math.max(0, 1 - r / 0.082) * 0.03;
      const x0 = Math.cos(a) * r, z0 = Math.sin(a) * r, x1 = last ? 0.03 : -0.13 + (i % 4) * 0.021, z1 = last ? (i % 4 - (left - 1) / 2) * 0.03 : 0.2 + row * Math.min(0.0185, 0.27 / rows);
      m.makeTranslation(x0 + (x1 - x0) * e, TOP + (last || e < 0.5 ? 0.018 : 0.001) + BEAD + h * (1 - e) + Math.sin(Math.PI * e) * 0.012, z0 + (z1 - z0) * e); this.beads.setMatrixAt(i, m);
    }
    this.beads.instanceMatrix.needsUpdate = true;
  }
  /** how far the drawing off is, 0 to 1; nought while the cup is over them */
  private get far(): number { return this.kind === 'beads' && this.drawn > 0 && this.drawn < COUNT ? this.drawn / COUNT : 0; }
  /** his coins on the table, a larger heap for a larger stake; 0: none */
  stake(coins: number): void { const n = coins <= 0 ? -1 : coins < 20 ? 0 : coins < 60 ? 1 : 2; this.stakes.forEach((m, i) => { m.visible = i === n; }); }
  tick(dt: number): void { this.t += dt; for (const s of this.folk) s.tick(dt); }
  /** m from him to it */ private get off(): number { const { pos } = this.game.hero, { at } = this.spot; return Math.hypot(pos.x - at.x, pos.y - at.y, pos.z - at.z); }
  /** nobody plays here, and he is too far off to see whether they move */
  private get asleep(): boolean { return !this.played && this.wakes <= 0 && this.off > ASLEEP; }
  /** their finished heads, once: one after the other as he comes, or at once when he is there. Until then each has the one of their own body */
  private wears(): Promise<void> {
    return (this.heads ??= (async () => { const all: Promise<void>[] = []; this.wakes = Infinity; for (const [i, s] of this.folk.entries()) { if (this.over) return; const on = headed(s.body, FOLK[i]!.head, false, false); all.push(on); if (this.off > ASLEEP) { await on; await good(); } } await Promise.all(all); this.wakes = HEADS; })());
  }
  draw(dt: number): void {
    if (!this.heads && this.off < HEADED) void this.wears(); let own = 0; for (const [i, s] of this.folk.entries()) if (this.played || (this.heads && this.wakes > 0)) { this.afar.back(s); own++; } else if (!this.afar.takes(`${this.spot.id}/${i}`, s, FOLK[i]!.role)) own++;
    if (this.asleep || !own) return; this.wakes -= dt;
    this.raised += Math.sign(this.lifted - this.raised) * Math.min(Math.abs(this.lifted - this.raised), dt * 2.6); const k = this.raised, e = k * k * (3 - 2 * k), up = Math.sin(Math.PI * e) * 0.16, j = this.shaken;
    // (off the dice it stands beside the tray, on the dealer's side)
    if (this.kind === 'beads') this.lay();
    const x = -0.3 * e + Math.sin(this.t * 43) * 0.016 * j, y = TOP + 0.018 * (1 - e) + up + Math.abs(Math.sin(this.t * 37)) * 0.02 * j, z = -0.17 * e + Math.cos(this.t * 39) * 0.012 * j; this.cup.position.set(x, y, z); this.cup.rotation.z = up * 1.6 + Math.sin(this.t * 41) * 0.09 * j;
    const [dealer] = this.folk; if (dealer) { const on = this.played ? 1 : 0; const f = this.far, c = Math.cos(this.spot.turn), w = Math.sin(this.spot.turn), h = f ? placed(this.spot, -0.13 + Math.sin(f * 44) * 0.035, TOP + 0.07, 0.03 + Math.abs(Math.sin(f * 44)) * 0.1 + f * 0.17) : this.kind === 'cards' ? placed(this.spot, this.hand?.x ?? -0.33, this.hand?.y ?? TOP + 0.045, this.hand?.z ?? 0.14) : placed(this.spot, x - 0.035, y + 0.2, z + 0.01);
      dealer.st.contact = on ? { weight: 1, right: { ...h, palm: { fingers: [c, -0.25, -w], back: [0, 1, 0] }, curl: 0.55 } } : undefined; }
    for (const s of this.folk) { s.idle = this.played ? null : this.game.camera; s.draw(dt); }
  }
  stop(): void { this.over = true; this.afar.stop(); for (const s of this.folk) s.stop(); this.group.removeFromParent(); ends(this.group); this.game.extras.delete(this); }
}
