// A person's head put together: skin, eyes, teeth, hair, and what sits round it.
import * as THREE from 'three/webgpu';
import { geometry, geometryAhead, readHead, type Head, type HeadFile } from './file';
import { t } from './tsl';
import { skinMaterial, teethMaterial, wear } from './skin';
import { Eyes, type EyeLook, type Size } from './eyes';
import { forelock } from './forelock';
import { hairMaterial, type HairLook } from './hair';
import { Cane, HAT, WHOLE, drops, hatGeometry, hatMaterial, sliceGeometry, tuck } from './hat';
import { band, collar, scarf } from './cloth';
import { comb } from './comb';
import { Ground, Sway, type Chain } from './sway';
import type { RIGS } from './light';
import { movesOf, type Face, type Moves } from './own';
import { speak } from './diction';
import { press } from './strain';

export interface Look { /** the colour of the strip of cloth tied round the head */ band?: [number, number, number]; /** how grained clean skin is, 0 to 1 (skin.ts) */ grain?: number; eyes?: EyeLook; lips?: [number, number, number]; /** single drops of rain on the skin, 0 to 1 */ drops?: number;
  /** how the face rests: moves under every other, and how far the eyes look up from under the lids (radians) */ rest?: Record<string, number>; up?: number; /** short of sleep, 0 to 1 */ tired?: number; /** wears his body's cap always: no hair is drawn inside it, or it would come out through the cloth */ cap?: boolean; hair?: HairLook; dirt: number; wet: number; sun: number; round: 'scarf' | 'collar'; light: keyof typeof RIGS; comb?: boolean; hat?: { up: number; back: number; tilt: number } }
/** the looks of those who have been here longest; whoever comes now brings his own, in his head's file (`look` in tools/faces/people/) */
export const LOOKS: Record<string, Look> = {
  'ren-tao': { rest: { browDownLeft: .4, browDownRight: .4 }, drops: 1, dirt: .75, wet: .62, sun: .8, round: 'scarf', light: 'picture', eyes: { iris: [.040, .018, .008], ring: [.009, .005, .003] }, hat: { up: .050, back: -.078, tilt: .05 } },
  zhen: { grain: 1, eyes: { iris: [.030, .0135, .0065], ring: [.007, .0038, .0024] }, lips: [.80, .66, .84], tired: .7, rest: { browDownLeft: .12, browDownRight: .12, eyeSquintLeft: .10, eyeSquintRight: .10, mouthPressLeft: .06, mouthPressRight: .06 }, up: .045, drops: 1, dirt: .10, wet: .22, sun: 0, round: 'collar', light: 'lantern', comb: true, hair: { root: [.0095, .0070, .0074], tip: [.0155, .0108, .0110], bound: [[0, 18, -88], [80, -20, -95]] } },
  // people in the street, nobody by name (row L16i)
  carrier: { grain: .8, dirt: .55, wet: .16, sun: .55, tired: .5, round: 'scarf', light: 'lamp', hair: { bound: [[0, 18, -88], [0, 76, -152]] } },
  'tea-seller': { dirt: .25, wet: .25, sun: .30, round: 'scarf', light: 'lamp', hair: { root: [.055, .052, .050], tip: [.20, .19, .185], under: .85, bound: [[0, 18, -88], [0, -40, -186]] } },
  porter: { dirt: .60, wet: .50, sun: .50, round: 'scarf', light: 'lamp' },
  roofer: { dirt: .45, wet: .25, sun: .50, round: 'scarf', light: 'lamp', hair: { root: [.26, .25, .24], tip: [.42, .41, .40] } },
  runner: { grain: .8, dirt: .35, wet: .20, sun: .25, round: 'scarf', light: 'lamp' },
  fishmonger: { grain: .8, dirt: .45, wet: .35, sun: .55, round: 'scarf', light: 'lamp', hair: { root: [.016, .014, .014], tip: [.036, .034, .034], bound: [[0, 18, -88], [0, -40, -186]] } },
  cook: { grain: .8, dirt: .20, wet: .45, sun: .15, round: 'scarf', light: 'lamp', hair: { root: [.07, .067, .065], tip: [.15, .145, .14] } },
  // mission 1: the young guard, who wears a helmet, and the owner of the night market
  ho: { hair: { root: [.011, .008, .006], tip: [.036, .021, .016] }, grain: .8, dirt: .12, wet: .20, sun: .12, eyes: { brim: .46 }, round: 'scarf', light: 'lamp', rest: { browDownLeft: .14, browDownRight: .14 } },
  'mrs-fong': { grain: .8, dirt: .06, wet: .10, sun: .20, round: 'collar', light: 'lamp', hair: { root: [.36, .345, .325], tip: [.70, .685, .655], bound: [[0, 18, -88], [0, -52, -140]] } },
  // the bosses and friends of missions 2 to 6
  kang: { cap: true, grain: .8, dirt: .05, wet: .10, sun: .15, round: 'collar', light: 'lamp', hair: { root: [.18, .176, .17], tip: [.68, .67, .65] } },
  'rail-king': { grain: .9, dirt: .30, wet: .25, sun: .35, round: 'scarf', light: 'lamp', rest: { browDownLeft: .1, browDownRight: .1 }, hair: { root: [.050, .046, .042], tip: [.40, .37, .33] } },
  yun: { band: [.034, .088, .093], grain: .8, dirt: .15, wet: .25, sun: .45, round: 'scarf', light: 'lamp', hair: { bound: [[0, 18, -88], [0, 86, -128]] } },
  officer: { cap: true, grain: .8, dirt: .03, wet: .20, sun: .10, round: 'collar', light: 'lamp' },
  'eldest-girl': { rest: { browDownLeft: .12, browDownRight: .12 }, grain: .6, dirt: .06, wet: .10, sun: .05, tired: .15, round: 'collar', light: 'lamp', hair: { bound: [[0, 18, -88], [0, -66, -134]] } },
  lo: { grain: .9, dirt: .12, wet: .10, sun: .10, round: 'collar', light: 'lamp', hair: { root: [.13, .128, .122], tip: [.36, .355, .34], bound: [[0, 18, -88], [0, 90, -136]] } },
  yip: { grain: .9, dirt: .08, wet: .14, sun: .10, round: 'collar', light: 'lamp', hair: { root: [.10, .098, .094], tip: [.30, .295, .285] } },
  sung: { grain: 1, dirt: 0, wet: .10, sun: .02, round: 'collar', light: 'lamp', hair: { bound: [[0, 18, -88], [0, 62, -156]] } },
  lin: { cap: true, grain: .8, dirt: .02, wet: .14, sun: .02, tired: .4, round: 'scarf', light: 'lamp', rest: { browDownLeft: .26, browDownRight: .26 } },
  'second-girl': { grain: .6, dirt: .06, wet: .10, sun: .05, tired: .2, round: 'scarf', light: 'lamp', hair: { bound: [[0, 18, -88], [0, -66, -134]] } },
  'smallest-girl': { grain: .5, dirt: .05, wet: .10, sun: .03, tired: .3, round: 'scarf', light: 'lamp', hair: { bound: [[0, 18, -88], [0, -66, -134]] } },
  latecomer: { grain: .9, dirt: .05, wet: .12, sun: .15, tired: .4, round: 'collar', light: 'lamp', hair: { root: [.26, .257, .25], tip: [.56, .55, .53], even: .6 } },
  cheung: { grain: .9, dirt: .15, wet: .20, sun: .25, tired: .5, round: 'collar', light: 'lamp' },
  nam: { cap: true, grain: .7, dirt: .12, wet: .15, sun: .10, round: 'scarf', light: 'lamp' },
  fei: { grain: .75, dirt: .08, wet: .15, sun: .05, round: 'scarf', light: 'lamp', tired: .3, hair: { bound: [[0, 18, -88], [0, 42, -172]] } },
  'madam-rain': { grain: .9, dirt: .05, wet: .45, sun: .10, tired: .6, round: 'collar', light: 'lamp', hair: { root: [.16, .158, .155], tip: [.36, .356, .35], even: .85, bound: [[0, 18, -88], [0, -48, -150]] } },
  'foreman-wu': { grain: .85, dirt: .15, wet: .10, sun: .35, round: 'collar', light: 'lamp', hair: { root: [.075, .073, .071], tip: [.36, .35, .34], grey: [.62, .61, .60], even: .8 } },
  watchman: { grain: .8, dirt: .35, wet: .20, sun: .45, tired: .5, round: 'scarf', light: 'lamp' },
  // mission 3: the father at the gate, his boy, and the second climber
  father: { grain: .8, dirt: .30, wet: .15, sun: .30, round: 'scarf', light: 'lamp' },
  left: { grain: .8, dirt: .35, wet: .25, sun: .50, round: 'scarf', light: 'lamp' },
  boy: { grain: .6, dirt: .30, wet: .10, sun: .25, round: 'scarf', light: 'lamp' },
  // the side stories of the stair street
  neighbour: { grain: .8, dirt: .12, wet: .12, sun: .40, tired: .3, round: 'collar', light: 'lamp', hair: { root: [.020, .019, .018], tip: [.050, .048, .046], grey: [.25, .245, .24], even: .7, bound: [[0, 18, -88], [0, -18, -156]] } },
  'miss-fu': { grain: .7, dirt: .05, wet: .10, sun: .05, tired: .8, round: 'collar', light: 'lamp', hair: { bound: [[0, 18, -88], [0, -72, -134]] } },
  'mr-fu': { grain: .8, dirt: .05, wet: .08, sun: .20, tired: .3, round: 'collar', light: 'lamp', hair: { root: [.40, .39, .38], tip: [.74, .73, .71] } },
  luk: { grain: .9, dirt: .15, wet: .55, sun: .60, round: 'scarf', light: 'lamp', hair: { root: [.045, .044, .043], tip: [.17, .165, .16], grey: [.55, .54, .53], even: .8 } },
  gao: { grain: .8, dirt: .02, wet: .10, sun: .05, round: 'collar', light: 'lamp', hair: { root: [.22, .218, .212], tip: [.50, .495, .48], grey: [.74, .73, .71], even: .6 } },
  'green-woman': { grain: .7, dirt: .02, wet: .15, sun: .03, tired: .6, round: 'collar', light: 'lamp', hair: { bound: [[0, 18, -88], [0, -78, -138]] } },
  'su-wan': { grain: .75, dirt: .02, wet: .10, sun: .02, round: 'collar', light: 'lamp', hair: { bound: [[0, 18, -88], [0, -78, -138]] } },
  shek: { grain: .9, dirt: .10, wet: .30, sun: .20, round: 'collar', light: 'lamp' },
  tsang: { grain: .8, dirt: .05, wet: .35, sun: .25, round: 'collar', light: 'lamp' },
  tung: { grain: .7, dirt: .03, wet: .25, sun: .10, round: 'collar', light: 'lamp' },
};

/** the chains her hair hangs on, in metres */
export const chainsOf = (file: HeadFile): Chain[] => file.chains.map((c) => ({ rest: c.joints.map((p) => new THREE.Vector3(...p).divideScalar(1000)), fat: c.fat.map((r) => .004 + r / 1000), swing: c.swing?.map((r) => r / 1000), front: c.front }));
/** how that head looks: as its own file says, or as the table does */
export const lookOf = (name: string, file: HeadFile): Look => file.look ?? LOOKS[name];
/** the head turned on the neck (radians: left, and down), as a matrix from its own space to the body's */
export function neck(file: HeadFile, left: number, down: number, to: THREE.Matrix4): THREE.Matrix4 {
  const about = new THREE.Vector3(0, file.lips.chin[1] / 1000 + .012, -.075), turn = new THREE.Euler(down, left, 0, 'YXZ');
  return to.makeRotationFromEuler(turn).setPosition(about.clone().sub(about.applyEuler(turn)));
}

export interface Options { /** not needed any more: the hair sees for itself whether the picture gathers frames */ gathers?: boolean; size?: Size; /** head, hair and hat alone: somebody else's body wears the clothes */ worn?: boolean; /** the shoulders of that body, in the head's space */ over?: Ground | null; /** its back, seen from behind */ back?: Ground | null; /** its chest, seen from the front */ chest?: Ground | null; /** no hair above this height (m, in the head's space): a cap is there */ top?: number; bare?: boolean; clay?: boolean }

export class Person {
  readonly group = new THREE.Group();
  readonly hat = new THREE.Group();
  readonly cane?: Cane;
  readonly eyes: Eyes;
  readonly today = wear();
  /** how far the eyes look up when nothing is asked of them (radians) */
  readonly up: number;
  private readonly mouth = { value: 0 };
  private readonly strain = new THREE.Vector4(0, 0, 0, 0);
  private readonly shut = { value: new THREE.Vector2() };
  /** what the materials read from this head (own.ts) */
  readonly face: Face;
  private readonly moving: Moves[] = [];
  /** the head, which turns on the neck; the hair follows it */
  readonly skull = new THREE.Bone();
  /** what the neck stands on */
  readonly trunk = new THREE.Bone();
  private readonly bones: THREE.Bone[] = [];
  private readonly laid: THREE.Matrix4[] = [];
  readonly sway: Sway;
  readonly triangles: Record<string, number> = {};
  private constructor(readonly head: Head, private readonly look: Look, o: Options) {
    const chains = chainsOf(head.file); this.up = look.up ?? 0;
    this.group.add(this.trunk, this.skull); this.bones.push(this.trunk, this.skull); this.trunk.matrixAutoUpdate = this.skull.matrixAutoUpdate = false;
    for (const c of chains) for (let i = 0; i < c.rest.length; i++) { const b = new THREE.Bone(); b.matrixAutoUpdate = false; this.group.add(b); this.bones.push(b); this.laid.push(b.matrix); }
    // (the number of bones is part of a shader: skin and teeth hang on two, hair on one of two numbers)
    const hung = (n: number): THREE.Skeleton => { const l = Array.from({ length: n }, (_, i) => this.bones[i] ?? this.trunk); return new THREE.Skeleton(l, l.map(() => new THREE.Matrix4())); }, two = hung(2), many = hung(this.bones.length <= 20 ? 20 : Math.max(72, this.bones.length));
    this.face = { group: this.group, strain: this.strain, head, look, today: this.today, shut: this.shut, mouth: this.mouth, tint: new THREE.Color(1, 1, 1) };
    const cut = o.size ?? 'close', size = cut === 'close' ? '' : ` ${cut}`, add = (what: string, g: THREE.BufferGeometry, m: THREE.Material, shade = true): THREE.Mesh => {
      const mesh = new THREE.SkinnedMesh(g, m); mesh.userData.face = this.face; const moves = (mesh.userData.moves = movesOf(g, this.skull.matrix)); if (moves.count) this.moving.push(moves);
      mesh.bind(what === 'hair' ? many : two, new THREE.Matrix4()); mesh.castShadow = shade; mesh.receiveShadow = true; mesh.frustumCulled = false; this.group.add(mesh);
      this.triangles[what] = (g.index?.count ?? 0) / 3; return mesh;
    };
    this.today.dirt.value = look.dirt; this.today.wet.value = look.wet; this.today.sun.value = look.sun; if (look.lips) this.today.lips.value.setRGB(...look.lips);
    add('skin', geometry(head, cut, true, o.worn), skinMaterial(o.clay));
    add('teeth', geometry(head, `teeth${size}`, false), teethMaterial(), false);
    this.eyes = new Eyes(head.file, cut); this.eyes.group.traverse((e) => { e.userData.face = this.face; }); this.skull.add(this.eyes.group); this.triangles.eyes = this.eyes.triangles; this.eyes.look(look.up ?? 0, 0); this.today.drops.value = look.drops ?? 0; this.today.tired.value = look.tired ?? 0;
    if (o.bare) { this.sway = new Sway(chains, null); return; }
    const cloth: THREE.Mesh[] = [], round = o.worn ? new THREE.Group() : (look.round === 'scarf' ? scarf : collar)(head.file.lips.chin[1] / 1000);
    round.traverse((m) => { m.castShadow = m.receiveShadow = true; }); this.group.add(round);
    round.traverse((m) => { if ((m as THREE.Mesh).isMesh && (m as THREE.Mesh).geometry.index) cloth.push(m as THREE.Mesh); });
    const lies = cloth.filter((m) => m.name === 'shoulders');
    const hair = geometry(head, `hair${size}`, false);
    if (look.hat) tuck(hair, look.hat);
    if (o.top !== undefined) { const p = hair.attributes.position, from = hair.index!.array, to: number[] = []; for (let i = 0; i < from.length; i += 3) if (Math.max(p.getY(from[i]), p.getY(from[i + 1]), p.getY(from[i + 2])) < o.top) to.push(from[i], from[i + 1], from[i + 2]); hair.setIndex(to); }
    const locks = hairMaterial(head.locks, !!head.file.cards, lies.length ? Ground.under(lies) : null);
    add('hair', hair, locks).userData.play = cut === 'play';
    if (look === LOOKS.ho && cut !== 'far') {
      // The brow hairs ride on his moving expression. These longer
      // strands hang from the skull, never from the eyebrows or hat.
      const main = this.triangles.hair;
      add('hair', forelock(cut === 'close'), locks, false).userData.play = cut === 'play';
      this.triangles.hair += main;
    }
    if (look.band && head.file.band) this.skull.add(band(head.file.band, look.band));
    if (look.comb) { const c = comb(); c.traverse((m) => { m.castShadow = m.receiveShadow = true; }); this.skull.add(c); }
    if (look.hat) {
      // both hats are there from the start, in one material: changing them costs nothing
      const cane = this.cane = new Cane(look.wet, this.hat);
      const m = hatMaterial(HAT, cane.wet, head.cane!), hats = [HAT, WHOLE].map((shape) => {
        const one = new THREE.Group(), hat = new THREE.Mesh(hatGeometry(shape, cut), m); hat.castShadow = hat.receiveShadow = true;
        one.add(hat);
        if (cut !== 'far') { const mesh = drops(shape, 150, o.worn); cane.beads.push(mesh); one.add(mesh); }
        this.hat.add(one); return one;
      }), hat = hats[0].children[0] as THREE.Mesh;
      hats[1].visible = false; this.hat.position.set(0, look.hat.up, look.hat.back); this.hat.rotation.x = look.hat.tilt; this.skull.add(this.hat);
      this.triangles.hat = hat.geometry.index!.count / 3;
    }
    this.sway = new Sway(chains, cloth.length ? Ground.under(cloth) : o.over ?? null, o.back ?? null, o.chest ?? null); this.turn(0, 0); this.settle();
  }
  /** the same head in several sizes, which share their pictures */
  static async sizes(name: string, sizes: Size[], o: Options = {}): Promise<Person[]> {
    const head = await readHead(name, sizes.flatMap((s) => s === 'close' ? ['close', 'hair'] : [s]));
    await Person.ahead(head, sizes, o); return Person.of(name, head, sizes, o);
  }
  /** what `of` puts together, made beforehand between the pictures: call it first where one can wait */
  static async ahead(head: Head, sizes: Size[], o: Options = {}): Promise<void> { for (const s of sizes) { await geometryAhead(head, s, true, !!o.worn); if (!o.bare) await geometryAhead(head, `hair${s === 'close' ? '' : ` ${s}`}`, false); } }
  static of(name: string, head: Head, sizes: Size[], o: Options = {}): Person[] { return sizes.map((size) => new Person(head, lookOf(name, head.file), { ...o, size })); }
  static async load(name: string, o: Options = {}): Promise<Person> { const head = await readHead(name, !o.size || o.size === 'close' ? ['close', 'hair'] : [o.size]); return new Person(head, lookOf(name, head.file), o); }

  /** his hat as it was before the cut, or with the piece gone */
  whole(yes: boolean): void {
    const [cut, whole] = this.hat.children;
    if (whole) { cut.visible = !yes; whole.visible = yes; }
    if (this.cane) this.cane.shape = yes ? WHOLE : HAT;
  }
  private piece: THREE.Group | null = null;
  /** the piece out of his hat, standing in the world where it was cut, about its own middle; always the same one, put back there */
  slice(): THREE.Group {
    if (!this.piece) {
      const g = sliceGeometry(HAT), mesh = new THREE.Mesh(g, hatMaterial(HAT, this.cane?.wet ?? this.today.wet, this.face.head.cane!)); g.computeBoundingBox(); g.boundingBox!.getCenter(mesh.position).negate();
      mesh.castShadow = mesh.receiveShadow = true; this.piece = new THREE.Group().add(mesh); // (its weave is drawn from where it lay in the hat, so the points stay as they are)
    }
    const { piece } = this, mid = piece.children[0].position.clone().negate();
    this.hat.updateWorldMatrix(true, false); this.hat.matrixWorld.decompose(piece.position, piece.quaternion, piece.scale); piece.position.copy(mid).applyMatrix4(this.hat.matrixWorld);
    return piece;
  }

  /** turn the head on the neck (radians): left, and down */
  turn(left: number, down: number): void {
    neck(this.head.file, left, down, this.skull.matrix); this.skull.matrixWorldNeedsUpdate = true;
  }
  /** the hair moves on by dt seconds; `settle` lets it come to rest at once */
  step(dt: number): void { this.sway.step(this.fromChest(), dt); this.lay(); }
  settle(): void { this.sway.settle(this.fromChest()); this.lay(); }
  /** how the chest that the hair hangs over has moved from its rest; the hair swings in its space, or a bow would leave the hair behind */
  readonly chest = new THREE.Matrix4();
  private readonly seen = new THREE.Matrix4();
  private fromChest(): THREE.Matrix4 {
    this.seen.copy(this.chest).invert(); this.sway.down.set(0, -9.81, 0).transformDirection(this.seen).multiplyScalar(9.81);
    return this.seen.multiply(this.skull.matrix);
  }
  private lay(): void { this.sway.bones(this.seen, this.laid); for (const m of this.laid) m.premultiply(this.chest); }

  /** how the face is set: any of the head's moves by name, 0 to 1 */
  set(asked: Record<string, number>): void {
    const moves = { ...asked }; for (const [n, v] of Object.entries(this.look.rest ?? {})) moves[n] = Math.max(v, moves[n] ?? 0);
    const names = this.head.file.moves;
    for (const m of this.moving) {
      names.forEach((n, i) => { m.much[i] = moves[n] ?? 0; });
      if (this.head.diction && m.count > names.length) speak(m.much, names.length, moves);
    }
    this.mouth.value = Math.min(1, (moves.jawOpen ?? 0) * 6 + (moves.mouthUpperUpLeft ?? 0) * 3);
    press(this.strain, moves, this.head.diction);
    this.shut.value.set(moves.eyeBlinkLeft ?? 0, moves.eyeBlinkRight ?? 0);
    this.eyes.close(moves.eyeBlinkLeft ?? 0, moves.eyeBlinkRight ?? 0, moves, this.head.diction);
  }
}

/** faces to judge */
export const FACES: Record<string, Record<string, number>> = {
  rest: {},
  blink: { eyeBlinkLeft: 1, eyeBlinkRight: 1 },
  speech: { jawOpen: .30, mouthFunnel: .22, mouthUpperUpLeft: .22, mouthUpperUpRight: .22, browInnerUp: .15 },
  smile: { mouthSmileLeft: .52, mouthSmileRight: .20, cheekSquintLeft: .45, cheekSquintRight: .2, eyeSquintLeft: .4, eyeSquintRight: .3 },
  anger: { browDownLeft: .9, browDownRight: .9, noseSneerLeft: .5, noseSneerRight: .5, mouthPressLeft: .5, mouthPressRight: .5, eyeSquintLeft: .4, eyeSquintRight: .4 },
};
