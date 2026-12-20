// Draws a fight: every telegraph as what it is, a shape on the floor or a line in the air that fills as the blow comes;
// the foes that have bodies as people (bodies.ts), and the rest still as stand-ins, capsules with a face. It reads the
// fight and keeps nothing the fight does not know.
import * as THREE from 'three/webgpu';
import { float, fract, positionWorld, step } from 'three/tsl';
import type { SpringCamera } from '../actors/camera';
import { clamp, TAU } from '../core/rng';
import { FOES, KIND_IDS, KINDS } from '../foes/data';
import type { Foe } from '../foes/foe';
import { tellProgress } from '../foes/foe';
import { HAWK_RIFLE } from './boss';
import { droneVariant } from '../foes/variants';
import { Bits, BladeTrail, Puffs, DUST, SOOT } from '../look/fx';
import { crossbow } from '../look/props';
import { drawnBlade } from '../hero/weapons/rack';
import { Ordnance } from './ordnance';
import { lookOf, type Gear } from '../game/items';
import type { Shared } from '../town/shared';
import type { Arena } from './arena';
import { FoeBodies, type FoeBody } from './bodies';
import { Devices } from './devices';
import type { Tell } from './events';
import type { Fight } from './fight';

/** A warning is hot; cold white-jade is only ever "take this". Colour is not all of it: danger on the floor is
 *  striped, with a light edge inside a dark one, on any ground; the edge doubles when the blow can no longer
 *  turn after you; and whoever is about to hit wears a "!" that grows at the same moment. */
const WARN = 0xff5a1f, DANGER = 0xe8200c, EDGE = 0xffffff, DARK = 0x160202, JADE = 0x9cf5d6, BOLT = 0x7fc8ff;

/** how a body lights up when it is hit: a short warm glint, the colour of the sparks it throws, and never the whole of them white */
export const HIT_FLASH = { color: 0xffc47a, strength: 0.42, secs: 0.07 };
/** the "!" is this large (m), and over a foe close by never larger than so much of the screen (points); the same for his bar */
const BANG = 0.62, BANG_PX = 34, BAR_PX = 84;
const V = new THREE.Vector3(), FAR = new THREE.Vector3();

/** a flat piece of ring facing +z (yaw 0), `arc` degrees of it */
function sector(inner: number, outer: number, arc: number): THREE.BufferGeometry {
  const n = Math.max(6, Math.ceil(arc / 8)), pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = ((i / n - 0.5) * arc * TAU) / 360, s = Math.sin(a), c = Math.cos(a);
    pos.push(s * inner, 0, c * inner, s * outer, 0, c * outer);
    if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 3, k, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}
/** the edge of a flat shape, as a band `w` wide running inside it; `pts` go round it, in metres */
function edge(pts: readonly (readonly [number, number])[], w: number): THREE.BufferGeometry {
  const n = pts.length, pos: number[] = [], idx: number[] = [];
  let area = 0;
  pts.forEach(([x, z], i) => { const [u, v] = pts[(i + 1) % n]; area += x * v - u * z; });
  const turn = Math.sign(area) || 1, normal = (a: readonly [number, number], b: readonly [number, number]) => { const x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1; return [(-z / l) * turn, (x / l) * turn]; };
  pts.forEach((p, i) => {
    const a = normal(pts[(i + n - 1) % n], p), b = normal(p, pts[(i + 1) % n]), k = w / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]);
    pos.push(p[0], 0, p[1], p[0] + (a[0] + b[0]) * k, 0, p[1] + (a[1] + b[1]) * k);
    const q = i * 2, r = ((i + 1) % n) * 2;
    idx.push(q, r, r + 1, q, r + 1, q + 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}
/** round a piece of ring, as sector() has it; a whole circle has no sides */
function round(inner: number, outer: number, arc: number): [number, number][][] {
  const n = Math.max(8, Math.ceil(arc / 6)), at = (r: number, i: number): [number, number] => { const a = ((i / n - 0.5) * arc * TAU) / 360; return [Math.sin(a) * r, Math.cos(a) * r]; };
  const run = (r: number, last: number) => Array.from({ length: last }, (_, i) => at(r, i));
  if (arc >= 360) return [run(outer, n), ...(inner > 0.05 ? [run(inner, n)] : [])];
  return [[...run(outer, n + 1), ...(inner > 0.05 ? run(inner, n + 1).reverse() : [[0, 0] as [number, number]])]];
}
/** a "!" in a triangle */
function bang(): THREE.Texture {
  const c = document.createElement('canvas'), g = c.getContext('2d')!;
  c.width = c.height = 128;
  g.lineJoin = 'round';
  g.beginPath(); g.moveTo(64, 14); g.lineTo(118, 112); g.lineTo(10, 112); g.closePath();
  g.lineWidth = 18; g.strokeStyle = '#160202'; g.stroke(); g.fillStyle = '#e8200c'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke();
  g.fillStyle = '#fff'; g.fillRect(57, 44, 14, 36); g.fillRect(57, 88, 14, 13);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const leave = <K, V>(m: Map<K, V[]>, k: K, v: V): void => { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); };
const bodyKey = (f: Pick<Foe, 'kind' | 'rare' | 'variant'>): string => `${f.variant ?? f.kind.id} ${f.rare}`, markKey = (t: Tell): string => `${t.foe.variant ?? t.foe.kind.id} ${t.attack.id}`;
const glow = (hex: number, opacity: number) => new THREE.MeshBasicNodeMaterial({ color: hex, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false });

interface Body { group: THREE.Group; lean: THREE.Group; skin: THREE.MeshStandardNodeMaterial; arm: THREE.Mesh; bar: THREE.Group; fill: THREE.Mesh; /** the stagger bar */ strain: THREE.Mesh; paper: THREE.Mesh | null; jade: THREE.Mesh; bang: THREE.Mesh; /** a person, in place of the capsule: whoever has one now (bodies.ts) */ real: FoeBody | null }
const STRAIN = 0xffc23a;
const FLASH = new THREE.Color(HIT_FLASH.color);
interface Mark { base: THREE.Mesh; fill: THREE.Mesh; /** dark, light; and both again, wider, for when it is locked */ edges: THREE.Mesh[] }

export class FightView {
  /** Replaced by the modelled sight in the Works. The generic view keeps
   * its standard telegraph whenever the city view is absent. */
  hawkHasSight = false;
  private readonly devices: Devices;
  private bodies = new Map<Foe, Body>();
  private marks = new Map<Tell, Mark>();
  private shapes = new Map<string, THREE.BufferGeometry>();
  // Who is gone leaves their body, mark or spark for the next of the kind: the renderer keeps all it ever drew, and an
  // evening of foes is hundreds.
  private readonly spare = { bodies: new Map<string, Body[]>(), marks: new Map<string, Mark[]>(), sparks: new Map<number, THREE.Mesh[]>() };
  private faint = glow(WARN, 0.4);
  private full = glow(DANGER, 0.9);
  private striped = glow(DANGER, 1);
  private filled = glow(DANGER, 0.72);
  private dark = glow(DARK, 0.9);
  private light = glow(EDGE, 1);
  private bang = new THREE.MeshBasicNodeMaterial({ map: bang(), transparent: true, depthTest: false, depthWrite: false, fog: false });
  private unit = new THREE.BoxGeometry(1, 1, 1);
  private shots: THREE.Mesh[] = [];
  private foeShot = glow(0xff8a3a, 1);
  private bolt = glow(BOLT, 1);
  /** the cut, what a blow throws, dust and smoke (look/fx.ts): each a pool made here, once */
  private readonly trail = new BladeTrail();
  private readonly bits = new Bits();
  private readonly puffs: Puffs;
  /** the Courier's own sword, where there is a body that holds one: the cut is drawn where it goes */
  sword: THREE.Mesh | null = null;
  private bow = new THREE.Group();
  private readonly handBow = crossbow();
  private bowStyle = '/';
  private readonly ordnance = new Ordnance(this.bow, this.handBow);

  /** The first-person hands and the weapon have a single shared draw. */
  dressBow(gear: Gear) {
    const { bow, coat } = gear.worn;
    const key = (bow ? bow.base + bow.grade : '') + '/' + (coat ? coat.base + coat.grade : '');
    if (this.bowStyle === key) return;
    const b = bow && lookOf(bow), c = coat && lookOf(coat);
    const next = crossbow({
      type: !bow ? undefined : bow.base === 'arc-bolt-mod' ? 'arc' : bow.base === 'visor-bow' ? 'company' : 'tram',
      stock: b && new THREE.Color(b.colour).getHex(), accent: b && new THREE.Color(b.accent).getHex(),
      coat: c && new THREE.Color(c.colour).getHex(), cuff: c && new THREE.Color(c.accent).getHex(),
    });
    this.ordnance.dress({
      accent: b && new THREE.Color(b.accent).getHex(),
      coat: c && new THREE.Color(c.colour).getHex(), cuff: c && new THREE.Color(c.accent).getHex(),
    });
    this.handBow.geometry.dispose();
    this.handBow.geometry = next.geometry;
    this.bowStyle = key;
  }
  private sparks: { mesh: THREE.Mesh; left: number; hex: number }[] = [];
  private flash = new Map<Foe, number>();
  /** the foes that are people; null where there are none (a test, a page that asked for stand-ins) */
  readonly people: FoeBodies | null;

  /** `people`: give the foes that have them real bodies, of this tier, in the street's shaders if there is a street */
  constructor(private scene: THREE.Scene, private camera: THREE.PerspectiveCamera, private fight: Fight, arena: Pick<Arena, 'wet'>, people?: { tier: 'phone' | 'desktop'; shared?: Shared }) {
    this.devices = new Devices(scene);
    this.people = people ? new FoeBodies(scene, camera, people.tier, people.shared) : null;
    // stripes 30 cm wide, the same way everywhere
    this.striped.opacityNode = step(float(0.5), fract(positionWorld.x.add(positionWorld.z).mul(1.2))).mul(0.42).add(0.2);
    const wet = new THREE.MeshStandardNodeMaterial({ color: 0x28333e, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.72, depthWrite: false });
    for (const b of arena.wet) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(b.max.x - b.min.x, b.max.z - b.min.z), wet);
      m.rotation.x = -Math.PI / 2;
      m.position.set((b.min.x + b.max.x) / 2, b.max.y - 0.6 + 0.015, (b.min.z + b.max.z) / 2);
      m.receiveShadow = true;
      scene.add(m);
    }
    this.puffs = new Puffs(84, people?.tier !== 'desktop');
    scene.add(this.trail.mesh, this.bits.mesh, this.puffs.mesh);
    // the crossbow and the hands that hold it (look/props.ts): one mesh
    const bow = this.handBow;
    bow.castShadow = false; bow.frustumCulled = false;
    this.bow.add(bow);
    scene.add(this.bow, this.ordnance.light);
    fight.on((e) => {
      const me = fight.hero.pos;
      if (e.type === 'fire' || e.type === 'blast') this.ordnance.record(e);
      if (e.type === 'blast') {
        this.bits.strike(e.at, e.charged ? 1.82 : 1.31, false);
        this.bits.paper(e.at, 0, 1, e.charged ? 15 : 10);
        this.puffs.dust(e.at, e.charged ? 11 : 7, e.radius * .42, [.55, .25, .12], .41, 3);
      }
      if (e.type === 'hit') {
        this.flash.set(e.hit.foe, HIT_FLASH.secs);
        // gold sparks the way the blow went, and the red paper of a firecracker: more of both for a harder blow
        const h = e.hit, { dx, dz } = h, hard = h.heavy || h.crit || h.killed;
        // Expose the impact on the near surface of the torso. The same pooled
        // streaks play on full bodies and stand-ins, once per contact.
        const surface = h.foe.kind.radius * 0.76, at = { x: h.at.x - dx * surface, y: h.at.y, z: h.at.z - dz * surface };
        this.bits.strike(at, hard ? 0.85 : 0.55, h.blocked);
        this.bits.sparks(at, dx, dz, h.blocked ? 12 : hard ? 10 : 6, h.blocked);
        if (!h.blocked) this.bits.paper(at, dx, dz, h.killed ? 9 : h.crit ? 4 : 2);
        if (h.killed) this.puffs.dust(h.foe.pos, 4, 0.8);
      }
      if (e.type === 'clang') this.bits.sparks({ x: me.x + Math.sin(fight.hero.facing) * 0.9, y: me.y + 1.2, z: me.z + Math.cos(fight.hero.facing) * 0.9 }, Math.sin(fight.hero.facing), Math.cos(fight.hero.facing), 10, true);
      if (e.type === 'parry') {
        const angle = fight.hero.facing;
        this.bits.strike(e.at, e.near ? 1 : 0.6, true);
        for (const side of [-1, 1]) this.bits.sparks(e.at, Math.cos(angle) * side, -Math.sin(angle) * side, e.near ? 7 : 4, true, 0.85);
      }
      if (e.type === 'thrown') this.puffs.dust(e.foe.pos, 4, 0.65, DUST, 0.38);
      if (e.type === 'strike' && e.tell.attack.ground && e.tell.spot) {
        const { spot, attack } = e.tell, cold = attack.id === 'freeze' || attack.id === 'ripple';
        this.bits.sparks(spot, 0, 0, 18, cold, 1.6);
        this.puffs.dust(spot, 9, attack.reach * 0.52, cold ? [0.46, 0.75, 0.96] : DUST, 0.55, 2.4);
      }
      if (e.type === 'spar') { this.bits.strike(e.at, 0.4, true); this.bits.sparks(e.at, 0, 0, 4, true, 0.6); }
      if (e.type === 'sever') { this.bits.strike(e.at, 0.58, true); this.bits.paper(e.at, 0, 0, 8); this.spark(e.at, e.foe.chest, JADE, 0.12); }
      // dust underfoot: where a foot is driven into the ground
      if (e.type === 'swing' && fight.hero.grounded) this.puffs.dust(me, e.heavy ? 5 : 3, e.heavy ? 0.7 : 0.45, DUST, 0.42);
      if (e.type === 'evade') this.puffs.dust(me, 4, 0.55, DUST, 0.42, 2);
      if (e.type === 'drop_strike') { this.puffs.dust(e.at, 9, 1, DUST, 0.55, 3.4); this.bits.sparks(e.at, 0, 0, 8, false, 0.8); }
      if (e.type === 'smoke') this.puffs.dust(e.at, 7, e.r * 0.7, SOOT, 0.6, e.r * 0.9);
      if (e.type === 'arc') this.spark(e.from, e.to, BOLT, 0.18);
      if (e.type === 'yank' || e.type === 'reel') this.spark(fight.hero.eye, e.foe.chest, JADE, 0.16);
    });
  }

  private shape(inner: number, outer: number, arc: number): THREE.BufferGeometry {
    const k = `${inner},${outer},${arc}`;
    let g = this.shapes.get(k);
    if (!g) this.shapes.set(k, (g = sector(inner, outer, arc)));
    return g;
  }
  private span(mesh: THREE.Object3D, a: THREE.Vector3Like, b: THREE.Vector3Like, w: number, h = w): void {
    const from = new THREE.Vector3().copy(a), to = new THREE.Vector3().copy(b), l = from.distanceTo(to);
    mesh.position.copy(from).lerp(to, 0.5);
    mesh.lookAt(to);
    mesh.scale.set(w, h, Math.max(0.01, l));
  }
  private spark(a: THREE.Vector3Like, b: THREE.Vector3Like, hex: number, secs: number): void {
    const mesh = this.spare.sparks.get(hex)?.pop() ?? new THREE.Mesh(this.unit, glow(hex, 0.95));
    this.span(mesh, a, b, 0.05);
    this.scene.add(mesh);
    this.sparks.push({ mesh, left: secs, hex });
  }

  private lend(f: Foe): Body {
    const b = this.spare.bodies.get(bodyKey(f))?.pop();
    if (!b) return this.body(f);
    b.real = null;
    this.scene.add(b.group);
    return b;
  }
  private body(f: Pick<Foe, 'kind' | 'rare'>): Body {
    const k = f.kind, group = new THREE.Group(), lean = new THREE.Group();
    const skin = new THREE.MeshStandardNodeMaterial({ color: k.tint, roughness: 0.65, emissive: WARN, emissiveIntensity: 0 });
    const dark = new THREE.MeshStandardNodeMaterial({ color: 0x1b1d22, roughness: 0.5 });
    const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; lean.add(o); return o; };
    add(new THREE.CapsuleGeometry(k.radius, k.height - 2 * k.radius, 8, 20), skin, 0, k.height / 2, 0);
    add(new THREE.BoxGeometry(k.radius * 1.1, 0.11, 0.16), dark, 0, k.height - 0.28, k.radius - 0.02);
    // what is in its hand says how it fights: a blade, a long blade, a gun, a lantern
    const long = k.id === 'red_mask' ? 2.6 : k.brain === 'shoot' ? 0.5 : k.brain === 'support' ? 0.35 : 0.9;
    const arm = add(new THREE.BoxGeometry(k.id === 'red_pole' ? 0.3 : k.brain === 'support' ? 0.28 : 0.07, k.id === 'red_pole' ? 0.3 : k.brain === 'support' ? 0.35 : 0.1, long), dark, k.radius + 0.08, k.height * 0.6, long / 2 - 0.1);
    if (k.guard) add(new THREE.BoxGeometry(0.5, 0.5, 0.05), new THREE.MeshStandardNodeMaterial({ color: k.tint, transparent: true, opacity: 0.45 }), 0, k.height * 0.62, k.radius + 0.22);
    const paper = k.talisman ? add(new THREE.BoxGeometry(0.12, 0.34, 0.02), new THREE.MeshStandardNodeMaterial({ color: 0xe9dfae, emissive: JADE, emissiveIntensity: 0 }), 0, k.height - 0.3, k.radius + 0.12) : null;
    const bar = new THREE.Group(), w = k.elite ? 1.3 : 0.8, top = k.height;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.06, 0.12), new THREE.MeshBasicNodeMaterial({ color: 0x101215, fog: false })), fill = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.07), new THREE.MeshBasicNodeMaterial({ color: f.rare ? 0xc08bff : k.elite ? 0xf0b040 : 0xd8d2c4, fog: false }));
    fill.position.z = 0.01;
    const strain = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.04), new THREE.MeshBasicNodeMaterial({ color: STRAIN, fog: false }));
    strain.position.set(0, -0.085, 0.01);
    bar.add(back, fill, strain);
    bar.position.y = top + 0.3;
    const jade = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshStandardNodeMaterial({ color: JADE, emissive: JADE, emissiveIntensity: 0.9 }));
    jade.position.y = top + 0.7;
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(BANG, BANG), this.bang);
    mark.position.y = top + 0.77; mark.renderOrder = 8;
    group.add(lean, bar, jade, mark);
    this.scene.add(group);
    return { group, lean, skin, arm, bar, fill, strain, paper, jade, bang: mark, real: null };
  }

  /** one of everything a fight may draw, for the warm-up behind the title (game/warm.ts) */
  stock(): THREE.Group {
    const all = new THREE.Group(), put = (g: THREE.BufferGeometry, ...ms: THREE.Material[]): void => { for (const m of ms) all.add(new THREE.Mesh(g, m)); };
    for (const kind of KIND_IDS.map((id) => KINDS[id])) { const b = this.body({ kind, rare: false }); this.scene.remove(b.group); all.add(b.group); }
    const rim = edge([[0, 0], [1, 0], [1, 1], [0, 1]], 0.1);
    put(this.unit, this.faint, this.full, this.striped, this.filled, this.bolt, this.foeShot, glow(BOLT, 0.95));
    put(this.shape(0, 1, 360), this.striped, this.filled);
    put(rim, this.dark, this.light); put(rim.toNonIndexed(), this.dark, this.light);
    return all;
  }

  private drawFoe(f: Foe, b: Body, dt: number): void {
    const now = this.fight.time, act = f.act, k = f.kind, meant = f.awake; // (two who spar warn nobody)
    b.group.position.set(f.pos.x, f.pos.y, f.pos.z);
    b.lean.rotation.set(0, f.facing, 0);
    const lying = f.st === 'down' || f.st === 'fallen' || f.st === 'dead';
    const lit = this.flash.get(f) ?? 0;
    this.flash.set(f, lit - dt);
    const t = act && !act.tell.struck ? tellProgress(act.tell, now) : 0, hot = meant ? t : 0;
    // a kind that has bodies is a person or is not drawn: a stand-in only for somebody in the fight whom no body could be
    // found for, so that nothing unseen ever strikes
    const person = !!this.people?.has(k.id), real = (b.real = this.people?.of(f) ?? null), top = real ? real.tall * (f.rare ? 1.08 : 1) : k.height;
    b.group.visible = !f.staged && (!person || !!real || f.awake || f.yielded || droneVariant(f.variant));
    b.lean.visible = !real && !droneVariant(f.variant);
    if (!b.group.visible) { if (real) real.hero.group.visible = false; return; }
    b.bar.position.y = top + (real ? 0.3 : 0.35); b.bang.position.y = top + (real ? 0.77 : 0.82);
    if (real && this.people) {
      // a person: the body shows what the capsule's lean and glow stood for
      const s = this.people.shown;
      s.flash = 0; s.flashColor = FLASH; s.flashStrength = HIT_FLASH.strength; s.seen = this.people.inSight(f.pos);
      real.show(f, dt, s);
    } else {
      b.lean.rotation.order = 'YXZ';
      b.lean.rotation.x = lying ? -Math.PI / 2 * Math.min(1, f.stT / 0.2) : f.st === 'stagger' || f.broken ? -0.35 : act && !act.tell.struck ? -0.22 * tellProgress(act.tell, now) : act && act.t < 0.2 ? 0.3 : 0;
      b.lean.position.y = lying ? k.radius : 0;
      b.skin.emissive.setHex(lit > 0 ? HIT_FLASH.color : WARN);
      b.skin.emissiveIntensity = lit > 0 ? HIT_FLASH.strength : hot * hot * 0.9;
      if (b.arm) b.arm.rotation.x = act && !act.tell.struck && act.a.strike !== 'shot' ? -1.5 * Math.min(1, t * 2) : act && act.t < 0.15 ? 0.5 : 0;
    }
    b.bar.visible = f.awake && f.alive && !f.boss && f.st !== 'fallen';
    b.bar.quaternion.copy(this.camera.quaternion);
    const w = k.elite ? 1.3 : 0.8, share = clamp(f.hp / f.maxHp, 0, 1);
    b.fill.scale.x = Math.max(0.001, share);
    b.fill.position.x = (-w * (1 - share)) / 2;
    b.strain.visible = f.stagger > 0.01; b.strain.scale.x = Math.max(0.001, f.stagger); b.strain.position.x = (-w * (1 - f.stagger)) / 2;
    (b.strain.material as THREE.MeshBasicNodeMaterial).color.setHex(f.broken && Math.sin(now * 22) > 0 ? 0xffffff : STRAIN);
    const taken = this.fight.fighter.hookFoe === f;
    b.jade.visible = taken;
    b.bang.visible = meant && !!act && !act.tell.struck && act.a.strike !== 'call';
    b.bang.quaternion.copy(this.camera.quaternion);
    // So large and no larger however near they come: between the lens and the hero it would cover him and the buttons.
    // (both hang level with the lens's own picture: what a metre is there, in points)
    const { camera } = this, at = V.copy(b.group.position).setY(b.group.position.y + b.bang.position.y), deep = -at.applyMatrix4(camera.matrixWorldInverse).z, tv = Math.tan((camera.fov * Math.PI) / 360), px = innerHeight / (2 * Math.max(0.3, deep) * tv);
    b.bang.scale.setScalar(Math.min(act?.tell.locked ? 1.5 : 1, (act?.tell.locked ? BANG_PX : BANG_PX * 0.75) / (BANG * px)));
    b.bar.scale.setScalar(Math.min(1, BAR_PX / (w * px)));
    // and not down among the buttons: it slides up the picture
    const low = -(camera.aspect < 1 ? 0.06 : 0.2), y = at.y / (Math.max(0.3, deep) * tv);
    if (b.bang.visible && deep > 0.3 && y < low && at.x > -0.2 * deep * tv * camera.aspect) b.bang.position.y += ((low - y) * deep * tv) / Math.max(0.3, camera.matrixWorld.elements[5]);
    b.jade.position.y = top + (b.bang.visible ? 1.5 : 0.75);
    if (b.paper) { b.paper.visible = f.talisman; (b.paper.material as THREE.MeshStandardNodeMaterial).emissiveIntensity = f.loose ? 1 : 0; }
  }

  private rims = new Map<string, THREE.BufferGeometry[]>();
  /** the edges of a tell's shape, in metres (a dash's: a strip one unit long) */
  private edges(t: Tell): THREE.Mesh[] {
    const a = t.attack, k = `${t.foe.kind.id} ${a.id}`;
    let gs = this.rims.get(k);
    if (!gs) {
      const r = a.strike === 'call' ? 1.6 : a.reach + (a.lunge ?? 0), spot = !!a.ground || a.strike === 'leap' || a.strike === 'smoke';
      const sides = (w: number): [number, number][][] => [1, -1].map((s) => [[s * a.reach, -0.5], [s * (a.reach - w), -0.5], [s * (a.reach - w), 0.5], [s * a.reach, 0.5]]);
      const ring = a.strike === 'dash' ? null : round(a.strike === 'call' ? 0.9 * r : spot ? 0 : a.inside ?? 0, r, spot || a.strike === 'call' ? 360 : a.arc ?? 360);
      const band = (w: number) => {
        if (!ring) { const g = new THREE.BufferGeometry(), p: number[] = []; for (const q of sides(w)) for (const i of [0, 1, 2, 0, 2, 3]) p.push(q[i][0], 0, q[i][1]); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return [g]; }
        return ring.map((pts) => edge(pts, w));
      };
      const join = (list: THREE.BufferGeometry[]) => { if (list.length === 1) return list[0]; const p = list.flatMap((g) => [...(g.index ? g.toNonIndexed() : g).getAttribute('position').array]), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g; };
      gs = [0.12, 0.06, 0.24, 0.15].map((w) => join(band(w)));
      this.rims.set(k, gs);
    }
    return gs.map((g, i) => new THREE.Mesh(g, i % 2 ? this.light : this.dark));
  }
  private drawTell(t: Tell): void {
    let m = this.marks.get(t);
    if (!m && (m = this.spare.marks.get(markKey(t))?.pop())) {
      for (const o of [m.base, m.fill, ...m.edges]) o.position.y = -1e4; // (out of sight until this one has a place)
      this.scene.add(m.base, m.fill, ...m.edges);
      this.marks.set(t, m);
    }
    const a = t.attack, line = a.strike === 'shot' || a.strike === 'pull' || a.strike === 'mark', strip = a.strike === 'dash', spot = !!a.ground || a.strike === 'leap' || a.strike === 'smoke';
    if (!m) {
      const g = line || strip ? this.unit : spot ? this.shape(0, 1, 360) : a.strike === 'call' ? this.shape(0.9, 1, 360) : this.shape((a.inside ?? 0) / (a.reach + (a.lunge ?? 0)), 1, a.arc ?? 360);
      m = { base: new THREE.Mesh(g, line ? this.faint : this.striped), fill: new THREE.Mesh(g, line ? this.full : this.filled), edges: line ? [] : this.edges(t) };
      m.base.renderOrder = 2; m.fill.renderOrder = 3;
      m.edges.forEach((e, i) => { e.renderOrder = 4 + (i % 2); });
      this.scene.add(m.base, m.fill, ...m.edges);
      this.marks.set(t, m);
    }
    const p = tellProgress(t, this.fight.time), show = (!t.struck || strip) && !(this.hawkHasSight && a.id === HAWK_RIFLE);
    m.base.visible = m.fill.visible = show;
    m.edges.forEach((e, i) => { e.visible = show && i >= 2 === t.locked; });
    if (!show) return;
    if (line) {
      if (!t.to) return;
      this.span(m.base, t.at, t.to, 0.02 + 0.03 * p); this.span(m.fill, t.at, new THREE.Vector3().lerpVectors(new THREE.Vector3().copy(t.at), new THREE.Vector3().copy(t.to), p), t.locked ? 0.1 : 0.05);
    } else if (strip) {
      if (!t.to) return;
      const from = { x: t.at.x, y: t.at.y + 0.06, z: t.at.z }, to = { x: t.to.x, y: t.to.y + 0.06, z: t.to.z };
      this.span(m.base, from, to, a.reach * 2, 0.02);
      this.span(m.fill, from, new THREE.Vector3().lerpVectors(new THREE.Vector3().copy(from), new THREE.Vector3().copy(to), p), a.reach * 2, 0.04);
      for (const e of m.edges) { e.position.set((from.x + to.x) / 2, (from.y + to.y) / 2 + 0.05, (from.z + to.z) / 2); e.lookAt(to.x, to.y + 0.05, to.z); e.scale.set(1, 1, Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z)); }
    } else {
      const c = spot ? t.spot : t.at, r = a.strike === 'call' ? 1.6 : a.reach + (a.lunge ?? 0);
      if (!c) return;
      for (const [o, k, y] of [[m.base, 1, 0.05], [m.fill, p, 0.07]] as const) { o.position.set(c.x, c.y + y, c.z); o.rotation.y = t.yaw; o.scale.set(r * k, 1, r * k); }
      // a blow with a safe middle fills from that middle's rim out, never over it
      if (a.inside && !spot) { const i = a.inside / r; m.fill.geometry = this.shape(i, i + (1 - i) * (Math.max(1, Math.round(p * 20)) / 20), a.arc ?? 360); m.fill.scale.set(r, 1, r); }
      for (const e of m.edges) { e.position.set(c.x, c.y + 0.09, c.z); e.rotation.y = t.yaw; }
    }
  }

  /** what to add to the scene this frame; the caller has set the camera */
  draw(dt: number, cam: SpringCamera): void {
    const { fight } = this, { fighter, hero } = fight;
    this.people?.begin(fight.time, fight.foes.filter((f) => !droneVariant(f.variant)), fight.hero.pos, this.camera.position);
    for (const f of fight.foes) { let b = this.bodies.get(f); if (!b) this.bodies.set(f, (b = this.lend(f))); this.drawFoe(f, b, dt); }
    for (const [f, b] of this.bodies) if (!fight.foes.includes(f)) { this.scene.remove(b.group); this.bodies.delete(f); this.flash.delete(f); leave(this.spare.bodies, bodyKey(f), b); }
    this.people?.end(dt);
    const tells = new Set(fight.foes.flatMap((f) => (f.act && !f.sparring ? [f.act.tell] : [])));
    this.devices.draw(fight.foes, tells, fight.time);
    for (const t of tells) this.drawTell(t);
    for (const [t, m] of this.marks) if (!tells.has(t)) { this.scene.remove(m.base, m.fill, ...m.edges); this.marks.delete(t); leave(this.spare.marks, markKey(t), m); }

    fight.shots.live.forEach((s, i) => {
      const m = (this.shots[i] ??= new THREE.Mesh(this.unit, this.bolt));
      if (s.weapon === 'firework' || s.weapon === 'rail-rifle') { m.visible = false; return; }
      if (!m.parent) this.scene.add(m);
      m.material = s.by === 'hero' ? this.bolt : this.foeShot;
      const l = s.by === 'hero' ? 1.2 : 0.6;
      this.span(m, { x: s.p.x - s.d.x * l, y: s.p.y - s.d.y * l, z: s.p.z - s.d.z * l }, s.p, Math.max(0.05, s.r));
      m.visible = true;
    });
    for (let i = fight.shots.live.length; i < this.shots.length; i++) this.shots[i].visible = false;
    // smoke: ink in water, rolling, with its rim where the cloud ends; and the dust of this frame
    this.puffs.begin(dt);
    fight.clouds.forEach((c, i) => this.puffs.cloud(c.at, c.r, fight.time, FOES.smoke - (c.until - fight.time), c.until - fight.time, 14, i));
    this.puffs.end();
    this.bits.update(dt);
    for (let i = this.sparks.length - 1; i >= 0; i--) { const s = this.sparks[i]; if ((s.left -= dt) <= 0) { this.scene.remove(s.mesh); this.sparks.splice(i, 1); leave(this.spare.sparks, s.hex, s.mesh); } }

    // the cut: the blade's edge drawn through the air where it goes
    const a = fighter.act, live = !!a && !a.grab && a.t >= a.move.wind - (a.weapon === 'guandao' ? a.move.active : .04) && a.t < a.move.wind + a.move.active + .07;
    this.trail.age(dt);
    if (a && live) {
      const c = hero.pos, thrust = a.arc <= 70, near = V, far = FAR;
      if (this.sword) {
        const s = drawnBlade(this.sword), g = s.geometry, pole = s !== this.sword;
        if (!g.boundingBox) g.computeBoundingBox();
        const long = g.boundingBox!.max.y;
        s.updateWorldMatrix(true, false);
        near.set(0, long * (pole ? .64 : .45), pole ? .056 : 0).applyMatrix4(s.matrixWorld);
        far.set(0, long * (pole ? 1 : 1.08), pole ? .074 : 0).applyMatrix4(s.matrixWorld);
        if (pole) this.ordnance.point(far);
      } else {
        // (no body: the blade goes round at the height of the hand, from one end of the arc to the other)
        const k = clamp((a.t - a.move.wind + 0.04) / (a.move.active + 0.11), 0, 1), ang = a.yaw + (k - 0.5) * (a.arc * Math.PI) / 180 * (a.move.id.length % 2 ? 1 : -1);
        near.set(c.x + Math.sin(ang) * 0.75, c.y + 1.1, c.z + Math.cos(ang) * 0.75); far.set(c.x + Math.sin(ang) * 1.25, c.y + 1.1, c.z + Math.cos(ang) * 1.25);
      }
      if (thrust) {
        // a thrust: a narrow stroke along the way the point goes
        const sx = Math.cos(a.yaw) * 0.07, sz = -Math.sin(a.yaw) * 0.07;
        near.set(far.x - sx, far.y, far.z - sz); far.set(far.x + sx, far.y, far.z + sz);
      }
      this.trail.feed(near, far);
      // the courier's own blade is always cold: a warm patch on the ground is somebody else's
      this.trail.colour(a.weapon === 'guandao' ? 0xb5fff1 : a.move.heavy ? 0x58b4ff : 0xdff2ff);
    }
    this.trail.write();
    this.ordnance.draw(dt, fighter, cam, fight.shots.live);
  }
}
