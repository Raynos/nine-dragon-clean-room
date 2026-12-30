// A finished head on the game's own body. The body's clips and its acting face stay as they are: this reads the neck, the
// head, the eyes and the moves of the mouth from them and gives them to the head, which has its own names for them.
import * as THREE from 'three/webgpu';
import { inSight } from '../hero/sight';
import { ends } from '../draw/ends';
import { finer, good, RANK } from '../look/finer';
import { geometryAhead, PHONE, readHead, type HeadFile } from './file';
import { lookOf, Person } from './person';
import { Ground } from './sway';
import { t, type N } from './tsl';
import { BODY_TINT } from '../hero/body';
import { MAT } from '../hero/geo';
import { MORPHS } from '../hero/head';
import type { Face } from '../hero/anim/face';
import type { Hero } from '../hero/hero';

type Way = readonly (readonly [move: string, by: number])[];
/** the body's moves of the face, by the head's names */
const SAME: Record<typeof MORPHS[number], Way> = {
  wide: [['mouthSmileLeft', .35], ['mouthSmileRight', .35]], pucker: [['mouthPucker', .9]], funnel: [['mouthFunnel', .9]],
  upperUp: [['mouthUpperUpLeft', .7], ['mouthUpperUpRight', .7]], lowerDown: [['jawOpen', .10]], press: [['mouthPressLeft', .9], ['mouthPressRight', .9]], fv: [['mouthPressLeft', .5], ['mouthPressRight', .5]],
  smileL: [['mouthSmileLeft', .8], ['cheekSquintLeft', .4]], smileR: [['mouthSmileRight', .8], ['cheekSquintRight', .4]], frownL: [['mouthFrownLeft', .8]], frownR: [['mouthFrownRight', .8]],
  browUpL: [['browInnerUp', .5]], browUpR: [['browInnerUp', .5]], browDownL: [['browDownLeft', 1]], browDownR: [['browDownRight', 1]], browInnerUp: [['browInnerUp', 1]],
  squintL: [['eyeSquintLeft', .9]], squintR: [['eyeSquintRight', .9]], cheekPuff: [], swallow: [],
};
/** how far the body's jaw drops (radians) when it is wide open, and what that is here */
const JAW = .24, OPEN = .55;
/** Both leads and townspeople keep their performance when a painted head
 * replaces the body's. A smaller head uses only the moves it has. */
export function expression(face: Face, now: Record<string, number>): void {
  for (const k of Object.keys(now)) now[k] = 0;
  MORPHS.forEach((m, i) => { const w = face.weights[i]; if (w > .002) for (const [move, by] of SAME[m]) now[move] = Math.min(1, (now[move] ?? 0) + w * by); });
  now.jawOpen = Math.min(1, (now.jawOpen ?? 0) + Math.max(0, face.jaw) / JAW * OPEN);
  // (its lids already rest where the painting has them; only what goes past that closes them)
  now.eyeBlinkLeft = now.eyeBlinkRight = Math.max(0, Math.min(1, (face.lid - .16) / .64));
}
/** from this many pixels of picture between chin and crown on, the finer size is drawn; and the finest, where it was asked for */
const NEAR = 105, CLOSE = 300, /** from here on the finest size is fetched, if it came without */ SOON = 170, /** below it eyes and teeth are less than a pixel and are left out: three draws of the eight that somebody far off costs */ DOT = 16;
/** Whoever goes ahead of the lens shows it the back of his head, and three draws for his eyes and teeth went into it in every picture. Farther round than this (the cosine to where the face looks: 120 degrees)
 *  nothing of them can be seen; and they go only after so many pictures in a row, so that a lens that comes round, or a cut, never finds a face without them */
const ROUND = -.5, SURE = 12;
export class Turned {
  private pictures = 0; private readonly eye = new THREE.Vector3(); private readonly to = new THREE.Vector3(); private readonly ahead = new THREE.Vector3();
  /** none of his lenses sees his face, nor has for a while */ get away(): boolean { return this.pictures > SURE; }
  /** `skull`: the head as it stands in the world, `eye`: where an eye is in it. Asked for every lens that draws him: one that sees his face is enough */
  sees(lens: THREE.Matrix4, skull: THREE.Matrix4, eye: THREE.Vector3): void {
    const to = this.to.setFromMatrixPosition(lens).sub(this.eye.copy(eye).applyMatrix4(skull)), ahead = this.ahead.setFromMatrixColumn(skull, 2); if (to.dot(ahead) > ROUND * Math.sqrt(to.lengthSq() * ahead.lengthSq())) this.pictures = 0;
  }
  /** a picture more */ next(): void { this.pictures++; }
  /** the picture jumps */ cut(): void { this.pictures = 0; }
}
export interface WornOptions { /** load the size for a face that fills the picture as well */ close?: boolean; /** but only once he can move, quietly, or as soon as the lens comes near: while he plays, his head is some 40 pixels tall in a picture of 720 */ later?: boolean; /** the body keeps its own hat or helmet */ keep?: boolean; /** he is the one who plays: the lens goes behind him, and stands in its place in every picture before he does. From behind, his eyes and teeth are not drawn */ plays?: boolean }

const DARK = new THREE.Color(0, 0, 0);
/** as the body does (hero/materials.ts): a flash of its own, and going dark and out of the picture grain by grain */
const LIT = t.uniform(new THREE.Color(0, 0, 0)).onObjectUpdate(({ object }: { object?: THREE.Object3D }) => (object?.userData.lit as THREE.Color | undefined) ?? DARK);
const GONE = t.uniform(0).onObjectUpdate(({ object }: { object?: THREE.Object3D }) => (object?.userData.gone as { value: number } | undefined)?.value ?? 0);
export function goes(m: THREE.NodeMaterial & { colorNode: N; emissiveNode?: N; maskNode: N }): void {
  if (m.userData.goes) return; m.userData.goes = true;
  if (m.colorNode) m.colorNode = m.colorNode.mul(GONE.mul(.85).oneMinus());
  m.emissiveNode = m.emissiveNode ? m.emissiveNode.add(LIT) : LIT;
  const here = t.float(52.9829189).mul(t.dot(t.screenCoordinate.xy, t.vec2(.06711056, .00583715)).fract()).fract().mul(.98).add(.01).greaterThan(GONE);
  m.maskNode = m.maskNode ? m.maskNode.and(here) : here;
}

/** a size that is not ready is drawn all the same, or it would never be: but no grain of it is seen */
const UNSEEN = { value: 1 };

export class Worn {
  /** from the finest to the coarsest, and the one that is drawn */
  private readonly people: Person[];
  private now_: Person;
  private readonly rest = { chest: new THREE.Matrix4(), neck: new THREE.Matrix4(), head: new THREE.Matrix4() };
  private readonly at = new THREE.Vector3();
  private tall = 0; private lens: THREE.PerspectiveCamera | null = null; private high = 0;
  /** eyes and teeth, and whether they are left out just now */ private readonly fine: THREE.Mesh[] = []; private dot = false; private small = false; private turned: Turned | null = null;
  /** the body's (hero.ts), in the head's own measure */ private readonly ball = new THREE.Sphere();
  /** as large as the body's own head, which grows with the body */ private readonly size: number;
  /** every piece of it, and whether it throws a shadow */
  private readonly pieces: [THREE.Mesh, boolean][] = [];
  private readonly now: Record<string, number> = {};
  /** the sizes that have not been in a picture yet, and what of them is still missing */
  private readonly raw = new Map<Person, Set<THREE.Object3D>>();
  /** the body still shows the head it came with */
  private old = true;
  /** makes the finest size, if he came without */ private fine_: (() => Promise<Person>) | null = null; private comes: Promise<Person> | null = null; private asked = false;
  /** it came while the lens was on his face: the size that stands there stays until the lens is away or the picture jumps */ private late: Person | null = null;
  private uncut = true; private readonly hung: { piece: THREE.Object3D; on: boolean; all: THREE.Object3D[] }[] = [];
  /** every size of it has been in a picture */ get ready(): boolean { return !this.raw.size; }

  private constructor(readonly body: Hero, people: Person[], place: THREE.Vector3, private readonly keep: boolean, size = 1, private readonly tone?: readonly number[]) {
    this.size = size; this.people = people; this.now_ = people[people.length - 1];
    // the eyes of the head come where the body's eyes are
    const { rig } = body;
    for (const bone of ['chest', 'neck', 'head'] as const) this.rest[bone].compose(rig.restPos[rig.id[bone]], rig.restQ[rig.id[bone]], new THREE.Vector3(1, 1, 1)).invert();
    body.lip = new THREE.Vector3(...this.now_.head.file.lips.seam)
      .multiplyScalar(size / 1000).add(place).applyMatrix4(this.rest.head);
    for (const p of people) this.takes(p, place);
    this.hat(true); this.cut();
    const { update } = body; body.update = (dt, state = null): void => { update.call(body, dt, state); this.follow(dt); };
  }
  /** a size more: from now on it is there to be drawn */
  private takes(p: Person, place: THREE.Vector3): void {
    const { body, size } = this; {
      p.group.position.copy(place); p.group.scale.setScalar(size); body.group.add(p.group);
      p.group.traverse((o) => {
        const mesh = o as THREE.Mesh; if (!mesh.isMesh) return;
        mesh.userData.lit = body.lit; mesh.userData.gone = UNSEEN; goes(mesh.material as unknown as Parameters<typeof goes>[0]); this.pieces.push([mesh, mesh.castShadow]); if (/teeth|eye|tear|flesh/.test((mesh.material as THREE.Material).name)) this.fine.push(mesh);
        // (all of it is drawn once wherever he is. The eyes alone were left out while he was out of the picture: so no size of him was ever complete, and all of them were drawn for ever)
        mesh.frustumCulled = false;
        let calls = 0; const drawn = (r: unknown): number => (r as THREE.WebGPURenderer).info.render.drawCalls;
        mesh.onBeforeRender = (r, _s, camera): void => { this.seen(r as unknown as THREE.WebGPURenderer, camera); calls = drawn(r); };
        // while its shader is being made, three.js passes over a mesh without a word: only the count of what was drawn tells
        mesh.onAfterRender = (r, s): void => { if (!s.overrideMaterial && drawn(r) > calls) this.raw.get(p)?.delete(mesh); };
        if (!this.raw.has(p)) this.raw.set(p, new Set()); this.raw.get(p)!.add(mesh);
      });
    }
  }
  /** the finest size, once. If it does not come, it may be asked for again a little later: the network may be gone */
  private brings(): Promise<Person> { return (this.comes ??= this.fine_!().catch((e: unknown) => { setTimeout(() => { this.comes = null; this.asked = false; }, 10_000); throw e; })); }
  /** it stands as the others do, with whatever they have on */
  private grows(p: Person): void {
    const one = this.people[0]!; if (this.people.includes(p) || !this.body.group.parent) return; this.fine_ = null; p.whole(this.uncut); p.hat.visible = one.hat.visible; for (const h of this.hung) { const c = h.piece.clone(); c.visible = h.on; p.skull.add(c); h.all.push(c); }
    this.takes(p, one.group.position); this.people.unshift(p); this.late = p; this.set(p); p.settle();
  }

  /** only the files of that head, for whoever puts it on soon */
  static async files(name: string, { close, later }: Pick<WornOptions, 'close' | 'later'> = {}): Promise<void> { await readHead(name, close && !later && !PHONE ? ['close', 'hair', 'play', 'far'] : ['play', 'far']); }
  /** That head's shapes while the page still waits for its pictures of the walls: 0.2 s that nobody has to wait for later. `on` takes them */
  static async ahead(name: string, o: Pick<WornOptions, 'close' | 'later'> = {}): Promise<void> {
    const close = !!o.close && !o.later && !PHONE, head = await readHead(name, close ? ['close', 'hair', 'play', 'far'] : ['play', 'far']);
    for (const s of close ? ['close', 'play', 'far'] : ['play', 'far']) for (const [part, turn, slim] of [[s, true, true], [`hair${s === 'close' ? '' : ` ${s}`}`, false, false]] as const) { await geometryAhead(head, part, turn, slim, true); await new Promise((r) => setTimeout(r)); }
  }
  /** put the head called `name` on that body, once its files are there */
  static async on(body: Hero, name: string, o: WornOptions = {}): Promise<Worn> {
    /* (on a phone the size of the game does for a film too, seen from half a metre: the body with its head takes 10 to 19 MB of the graphics card then, not 45 to 52) */ const near = !!o.close && !PHONE, close = near && !o.later;
    const head = await readHead(name, close ? ['close', 'hair', 'play', 'far'] : ['play', 'far']), { rig } = body, { chains } = head.file;
    await Person.ahead(head, close ? ['close', 'play', 'far'] : ['play', 'far'], { worn: true });
    const size = sizeOn(body, name), place = atCollar(body, head.file, size, o.keep || LEADS.has(name));
    const cloth = chains.length ? shoulders(body, place, size) : null, over = cloth && Ground.under(cloth, .01), back = cloth && Ground.behind(cloth, .006), chest = cloth && chains.some((c) => c.front !== undefined) ? Ground.before(cloth, .01) : null;
    const as = { worn: true, over, back, chest, top: lookOf(name, head.file)?.cap ? (rig.m.headY + .102 * rig.m.hk - place.y) / size : undefined };
    const worn = new Worn(body, Person.of(name, head, close ? ['close', 'play', 'far'] : ['play', 'far'], as), place, !!o.keep, size, neckTone(head.file.skin, lookOf(name, head.file)?.sun ?? 0));
    if (o.plays) worn.turned = new Turned(); if (near && !close) { worn.fine_ = async () => { /* (all four, as the films ask for them: his body there shares these) */ const fine = await readHead(name, ['close', 'hair', 'play', 'far']); await Person.ahead(fine, ['close'], { worn: true }); return Person.of(name, fine, ['close'], as)[0]!; }; finer(RANK.walls, () => worn.brings(), async (p) => { await good(); worn.grows(p); }); } return worn;
  }
  /** the picture jumps to another place or time: the hair hangs still at once */
  cut(): void { this.turned?.cut(); if (this.late && !this.raw.has(this.late)) this.late = null; this.follow(0); for (const p of this.people) { this.set(p); p.settle(); } }

  /** Ren Tao's hat: whole, as it is until Zhen cuts it (mission 1, C3), or with the piece gone; in every size, and at once */
  hat(whole: boolean): void { this.uncut = whole; for (const p of this.people) p.whole(whole); }
  /** Switching head sizes never changes how long he has been out in the rain. */
  inRain(hat: THREE.Vector4, coat: THREE.Vector4): Person['cane'] {
    for (const p of this.people) p.cane?.rain(hat, coat, p.today, !this.raw.has(p));
    return !this.old && this.body.group.visible && this.now_.hat.visible ? this.now_.cane : undefined;
  }
  /** the piece she cuts out, in the world, where it is at this moment; whoever asks adds it to the scene and moves it. Ask once while loading, so that it is ready to be drawn; asked again, the same piece is back in its place */
  slice(): THREE.Group { this.set(this.people[0]); return this.people[0].slice(); }

  /** a piece that hangs on the head, in the head's own measure (a false beard): on it in every size at once. What comes back puts it on and takes it off */
  hang(piece: THREE.Object3D): (on: boolean) => void { const all = this.people.map((p) => { const c = piece.clone(); p.skull.add(c); return c; }), h = { piece, on: true, all }; this.hung.push(h); return (on) => { h.on = on; for (const c of all) c.visible = on; }; }

  /** the body's own head and hat are not drawn any more */
  private takeOff(): void {
    this.old = false; if (this.tone) dye(this.body, this.tone);
    // (they leave the graphics card as well: in no scene any more, nothing would free them when the place goes. 25 MB a visit in all)
    for (const m of this.body.meshes) if (m.name === 'head' || m.name === 'eyeShade') { this.body.group.remove(m); ends(m); }
    for (const piece of this.body.costume) {
      if (this.keep || piece.part !== 'hat') continue;
      const mesh = this.body.meshes.find((m) => m.name === piece.mesh) as THREE.Mesh | undefined, index = mesh?.geometry.index; if (!index) continue;
      for (let i = 0; i < index.count; i += 3) { const a = index.getX(i); if (a >= piece.first && a < piece.end) { index.setX(i + 1, a); index.setX(i + 2, a); } }
      index.needsUpdate = true;
    }
  }

  /** how large it stands in the picture; a shadow's camera does not count */
  private seen(renderer: THREE.WebGPURenderer, camera: THREE.Camera): void {
    const c = camera as THREE.PerspectiveCamera; if (!c.isPerspectiveCamera) return;
    this.lens = c; this.high = renderer.domElement.height; this.measure(); this.sees(c);
  }
  /** (measured again before each picture: after a cut to a close-up he must not stand there for one picture as he looks from far off) */
  private measure(): void {
    const c = this.lens; if (!c) return;
    const away = this.at.setFromMatrixPosition(this.people[0].group.matrixWorld).distanceTo(_v.setFromMatrixPosition(c.matrixWorld));
    this.tall = .22 / (2 * away * Math.tan(c.fov * Math.PI / 360) / c.zoom) * this.high;
  }

  private sees(lens: THREE.Camera): void { if (!this.turned) return; const { skull, eyes } = this.now_; this.turned.sees(lens.matrixWorld, skull.matrixWorld, eyes.at); }

  /** the bone's turn away from its rest, in the body's own space */
  private bone(name: 'chest' | 'neck' | 'head', to: THREE.Matrix4): THREE.Matrix4 {
    to.copy(this.rest[name]);
    for (let b: THREE.Object3D | null = this.body.bones[this.body.rig.id[name]]; b && b !== this.body.group; b = b.parent) to.premultiply(_a.compose(b.position, b.quaternion, b.scale));
    return to;
  }

  /** once a frame, after the body has moved */
  follow(dt: number): void {
    this.measure(); this.turned?.next(); if (this.lens) this.sees(this.lens); if (this.fine_ && !this.asked && !this.old && this.tall > SOON) { this.asked = true; this.brings().then((p) => { this.grows(p); }, (e: unknown) => { console.warn('the finest size of a head does not come:', e); }); }
    const at = this.people.indexOf(this.now_), n = this.people.length, big = (i: number): number => (i === n - 1 ? 0 : i === n - 2 ? NEAR : CLOSE) * (i === at ? .9 : 1);
    for (const [q, left] of this.raw) { let missing = false; q.group.traverseVisible((o) => { missing ||= left.has(o); }); if (q.group.visible && !missing) { this.raw.delete(q); q.group.traverse((o) => { if (o.userData.gone === UNSEEN) o.userData.gone = this.body.gone; if ((o as THREE.SkinnedMesh).isSkinnedMesh) inSight(o as THREE.Mesh, this.ball); else if ((o as THREE.Mesh).isMesh) o.frustumCulled = true; }); } }
    this.ball.center.copy(this.body.ball.center).sub(this.people[0]!.group.position).divideScalar(this.size); this.ball.radius = this.body.ball.radius / this.size;
    // a size that cannot be drawn yet leaves the one before it standing, and the first of all the body's own head: nobody is ever without one
    if (this.old && this.raw.size < this.people.length) this.takeOff();
    if (this.late && !this.raw.has(this.late) && this.tall < CLOSE) this.late = null;
    const want = this.people.find((q, i) => q !== this.late && this.tall >= big(i))!, p = this.raw.has(want) ? this.people.find((q) => !this.raw.has(q)) ?? want : want, { face } = this.body.anim, here = this.body.gone.value < .99, skin = this.body.meshes[0];
    // it is drawn for the same cameras and throws its shadow as long as the body does
    for (const [m, casts] of this.pieces) { m.layers.mask = skin.layers.mask; m.castShadow = casts && skin.castShadow && m.userData.gone !== UNSEEN; }
    for (const q of this.people) q.group.visible = here && (q === p || this.raw.has(q));
    for (const q of this.raw.keys()) if (q !== p) { this.set(q); q.step(dt); }
    this.set(p); if (p !== this.now_) { this.now_ = p; p.settle(); } else p.step(dt);
    expression(face, this.now);
    const dot = !this.raw.size && (!!this.turned?.away || this.tall < (this.small ? DOT * 1.15 : DOT)); this.small = this.tall < (this.small ? DOT * 1.15 : DOT); if (dot !== this.dot) { this.dot = dot; for (const m of this.fine) m.visible = !dot; }
    p.set(this.now); p.eyes.focus(p.up - face.eyePitch, face.eyeYaw, face.focus, this.size);
  }
  /** chest, neck and head stand as the body's do */
  private set(p: Person): void {
    const { x, y, z } = p.group.position;
    for (const [bone, to] of [['chest', p.chest], ['neck', p.trunk.matrix], ['head', p.skull.matrix]] as const) this.bone(bone, to).multiply(_a.makeTranslation(x, y, z)).premultiply(_a.makeTranslation(-x, -y, -z));
    if (this.size !== 1) for (const { elements: e } of [p.chest, p.trunk.matrix, p.skull.matrix]) for (const i of [12, 13, 14]) e[i] /= this.size; // (these three are in the head's own measure)
    p.trunk.matrixWorldNeedsUpdate = p.skull.matrixWorldNeedsUpdate = true;
  }
}

/** these two stand as the approved pictures and the films have them */ const LEADS: ReadonlySet<string> = new Set(['ren-tao', 'zhen']);
/** How far a finished head goes down onto its collar (m), at rest: a face made for another body, or a very tall one, else stands on too long a neck. Its chin
 *  comes as near to the seam as is natural (`neckLine` in hero/garments.ts), and no head goes down by more than 26 mm */
export function sits(body: Pick<Hero, 'rig'>, chin: number): number { const { m } = body.rig, s = m.H / 1.75; return Math.max(0, Math.min(.026 * s, chin - m.neckY - .032 * s)); }

/** Register the eye line, then bring a high chin down to the collar. A
 * helmet or one of the two leads fixes the height independently. */
export function atCollar(body: Pick<Hero, 'rig'>, file: HeadFile, size: number, fixed = false): THREE.Vector3 {
  const { rig } = body, { eyes } = file;
  const mid = new THREE.Vector3(...eyes[0]).add(new THREE.Vector3(...eyes[1])).divideScalar(2000); mid.x = 0;
  const place = rig.restPos[rig.id.eyeL].clone().add(rig.restPos[rig.id.eyeR]).multiplyScalar(.5).addScaledVector(mid, -size);
  if (!fixed) place.y -= sits(body, place.y + size * file.lips.chin[1] / 1000);
  return place;
}

/** the neck as it is seen: its painted colour, tanned as the head's own material does it (skin.ts) */
export const neckTone = (skin: readonly number[] | undefined, sun: number): number[] | undefined => skin?.map((v, i) => v * (1 - sun * [.03, .10, .26][i]));

/** Hands, arms and chest take the tone of the neck; what is shaded in them stays, for every point is only multiplied */
export function dye(body: Hero, tone: readonly number[]): void {
  for (const m of body.meshes as THREE.Mesh[]) {
    const { mat, color } = m.geometry.attributes; if (m.name === 'head' || !mat || !color) continue;
    // (a body with bare arms has a warmer skin than the others, and says so: hero/body.ts)
    const warm = (m.userData.tone as readonly number[] | undefined) ?? [1, 1, 1], by = tone.map((v, i) => v / (body.body.skinTone[i] * BODY_TINT * warm[i]));
    let any = false; for (let v = 0; v < mat.count; v++) if (Math.round(mat.getX(v)) === MAT.skin) { any = true; color.setXYZ(v, color.getX(v) * by[0], color.getY(v) * by[1], color.getZ(v) * by[2]); }
    if (any) color.needsUpdate = true;
  }
}

/** How large a finished head is on that body: all are painted for somebody of 1.75 m, and on a man of two metres such a head is too small */
export const sizeOn = (body: Pick<Hero, 'rig'>, name: string): number => LEADS.has(name) ? 1 : Math.max(.9, Math.min(1.1, body.rig.m.hk));

/** the body's shoulders, collar and back at rest, in the head's space: long hair lies on them */
export function shoulders(body: Pick<Hero, 'meshes'>, place: THREE.Vector3, size = 1): THREE.Mesh[] {
  return (body.meshes as THREE.Mesh[]).filter((m) => m.name === 'skin' || m.name === 'gear').map((m) => {
    const p = m.geometry.attributes.position, from = m.geometry.index!, index: number[] = [], top = m.name === 'gear' ? -.045 : -.13; // (a collar stands high at the nape, and hair hangs outside it)
    const inside = (i: number) => {
      const y = (p.getY(i) - place.y) / size;
      return y < top && y > -.62;
    };
    for (let i = 0; i < from.count; i += 3) {
      const a = from.getX(i), b = from.getX(i + 1), c = from.getX(i + 2);
      if (inside(a) && inside(b) && inside(c)) index.push(a, b, c);
    }
    const g = new THREE.BufferGeometry().setAttribute('position', p).setIndex(index), one = new THREE.Mesh(g); one.position.copy(place).multiplyScalar(-1 / size); one.scale.setScalar(1 / size); return one;
  });
}
const _a = new THREE.Matrix4(), _v = new THREE.Vector3();
