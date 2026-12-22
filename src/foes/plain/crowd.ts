// Everybody in a fight as plain bodies, and what they throw, aim and drop. Reads the fight and changes nothing in it.
// Cost: four draws for all the bodies, four for their shadows and at most four for what glows, whoever is there. Seven foes
// and the player were 270 pieces, 0.2 ms of the processor (1.3 at worst) and 18 draws with the ground, the shadows and the
// warnings in it, taken while others worked. `foes.cost()` on the page says it again.
import * as THREE from 'three/webgpu';
import { outranks } from '../../combat/ease';
import type { Fight } from '../../combat/fight';
import { HURT } from '../../combat/hurt';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import { FOES } from '../data';
import { fieldOf, type Field } from '../field';
import { tellProgress, type Foe } from '../foe';
import { Body, type Doing } from './body';
import { COURIER, DRESS } from './dress';
import { figure, HAS, type Figure } from './figure';
import { Pool } from './pool';

const m = new THREE.Matrix4(), q = new THREE.Quaternion(), a = new THREE.Vector3(), b = new THREE.Vector3(), s = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), NONE = new THREE.Quaternion();
/** the player's moves, by which swing they look like */
const MOVES: Readonly<Record<string, string>> = { cut: 'cut', 'back cut': 'back', thrust: 'thrust', 'draw cut': 'cut', launch: 'back', 'sky cut': 'down', 'sky fall': 'down', 'lantern sweep': 'cut', 'nine dragons': 'down' };

/** something a kind has in the air or on the ground, for as long as it says */
interface Thrown { ball?: { from: Vec; to: Vec; t: number; air: number } | null }

export class Crowd {
  readonly group = new THREE.Group();
  readonly cloth = new Pool();
  readonly light = new Pool(new THREE.MeshBasicNodeMaterial({ transparent: true, opacity: 0.92, fog: false }));
  private readonly bodies = new Map<Foe, Figure>();
  private readonly hero = new Body(COURIER);
  private readonly struck = new Map<Foe, number>();
  private readonly field: Field;
  private hurt = 9;
  private readonly tint = new THREE.Color();
  private readonly red = new THREE.Color(0xff3a1e);
  private readonly amber = new THREE.Color(0xffd27a);
  private readonly do: Doing = { x: 0, y: 0, z: 0, facing: 0, ahead: 0, aside: 0, grounded: true, stance: '', blow: null, reel: 0, lie: 0, spent: false, hang: false };
  constructor(private readonly fight: Fight) {
    this.field = fieldOf(fight);
    this.group.add(this.cloth.group, this.light.group);
    fight.on((e) => { if (e.type === 'hit') this.struck.set(e.hit.foe, 0); if (e.type === 'hurt') this.hurt = 0; });
  }

  /** a glowing line, so thick */
  line(p: Vec, to: Vec, thick: number, hue: number, pool = this.light): void {
    a.copy(p); b.copy(to).sub(a);
    const l = b.length();
    if (l < 1e-3) return;
    q.setFromUnitVectors(Z, b.normalize());
    m.compose(a.addScaledVector(b, l / 2), q, s.set(thick, thick, l));
    pool.add('box', m, hue);
  }
  ball(p: Vec, size: number, hue: number, pool = this.light): void { pool.add('ball', m.compose(a.copy(p), NONE, s.set(size, size, size)), hue); }

  /** `feet`: where the hero is between two ticks. 0.2 ms for eight bodies */
  draw(dt: number, feet: Vec, eye: Vec, bars = true): void {
    const { fight, cloth, light } = this, { hero: h, fighter } = fight, d = this.do;
    cloth.begin(); light.begin();
    // ---- the player
    this.hurt += dt;
    const c = Math.cos(h.facing), n = Math.sin(h.facing), act = fighter.act;
    Object.assign(d, { x: feet.x, y: feet.y, z: feet.z, facing: h.facing, ahead: h.vel.x * n + h.vel.z * c, aside: h.vel.x * c - h.vel.z * n, grounded: h.grounded, stance: fighter.parrying > 0 ? 'ward' : 'ready', blow: null, reel: Math.max(0, 1 - this.hurt / 0.35), lie: fighter.down ? 1 : fighter.floored ? clamp((HURT.down - fighter.floored.t) / 0.4, 0, 1) : 0, spent: false }); // (thrown any way, this body lies on its back)
    if (act) { const k = act.move, t = act.t; d.blow = { id: MOVES[k.id] ?? 'cut', u: t < k.wind ? t / k.wind : t < k.wind + k.active ? 1 + ((t - k.wind) / k.active) * 0.25 : 1.25 + clamp((t - k.wind - k.active) / Math.max(0.05, k.end - k.wind - k.active), 0, 1) * 0.75 }; }
    cloth.flash = this.hurt < 0.08 ? 0.25 : 0;
    this.hero.draw(d, dt, cloth);
    // ---- the others
    for (const f of fight.foes) { this.foe(f, dt, eye, bars); if (bars && f.alive && !f.yielded && f.st !== 'fallen' && outranks(f.level, fighter.level)) this.above(f, eye); }
    for (const f of this.bodies.keys()) if (!fight.foes.includes(f)) { this.bodies.delete(f); this.struck.delete(f); }
    for (const l of this.field.lamps) { this.line({ x: l.at.x, y: l.at.y - 3.6, z: l.at.z }, l.at, 0.09, 0x3a3f45, cloth); this.ball(l.at, 0.34, l.lit ? 0xffe2b0 : 0x1a1c20, l.lit ? light : cloth); }
    for (const x of fight.shots.live) {
      const big = x.r > 0.14 ? 0.1 : 0.075, mine = x.by === 'hero';
      this.line({ x: x.p.x - x.d.x * 0.5, y: x.p.y - x.d.y * 0.5, z: x.p.z - x.d.z * 0.5 }, x.p, big, mine ? 0x9fe8ff : 0xffa14a);
    }
    cloth.flash = 0;
    cloth.end(); light.end();
  }

  /** Two red arrowheads, one on the other, over whoever outranks him so far that two blows can kill. They are there from the
   *  first sight of him, not once he has noticed. Dark round the edge, and a shape of their own: colour does not tell it alone */
  private above(f: Foe, eye: Vec): void {
    const dx = eye.x - f.pos.x, dz = eye.z - f.pos.z, yaw = Math.atan2(dx, dz), w = clamp(Math.hypot(dx, eye.y - f.pos.y, dz) * 0.014, 0.13, 0.5), c = Math.cos(yaw), n = Math.sin(yaw), y = f.pos.y + f.kind.height + 0.42 + w * 0.6;
    const at = (x: number, up: number, out: number): Vec => ({ x: f.pos.x + c * x + n * out, y: y + up, z: f.pos.z - n * x + c * out });
    for (const up of [0, w * 0.75]) for (const side of [-1, 1]) {
      this.line(at(side * w * 1.12, up - w * 0.1, 0), at(-side * w * 0.12, up + w * 0.82, 0), w * 0.52, 0x14080a);
      this.line(at(side * w, up, w * 0.3), at(0, up + w * 0.7, w * 0.3), w * 0.26, 0xff3a1e);
    }
  }

  private foe(f: Foe, dt: number, eye: Vec, bars: boolean): void {
    const { cloth, light, do: d, fight } = this, kind = f.kind.id as string;
    if (!HAS(kind)) return;
    let body = this.bodies.get(f);
    if (!body) this.bodies.set(f, body = figure(kind));
    const since = (this.struck.get(f) ?? 9) + dt, look = f.mind?.look;
    this.struck.set(f, since);
    const c = Math.cos(f.facing), n = Math.sin(f.facing), low = f.st === 'down' || f.st === 'fallen' || f.st === 'dead', hang = f.alive && !!f.line?.held;
    Object.assign(d, { x: f.pos.x, y: f.pos.y, z: f.pos.z, facing: f.facing, ahead: f.vel.x * n + f.vel.z * c, aside: f.vel.x * c - f.vel.z * n, grounded: f.grounded || low || look?.stance === 'prone',
      stance: look?.stance && (!DRESS[kind] || look.stance in DRESS[kind].stances) ? look.stance : 'ready', blow: null, spent: !!look?.spent || f.yielded, hang,
      reel: low || hang ? 0 : f.st === 'stagger' || f.st === 'broken' ? 0.55 + 0.45 * Math.max(0, 1 - since / 0.3) : Math.max(0, 1 - since / 0.28) * 0.8, lie: low ? (f.st === 'down' ? clamp((FOES.down - f.stT) / 0.5, 0, 1) : 1) : f.st === 'air' && !hang ? 0.45 : 0 });
    if (kind === 'shield' && look?.k === 0 && !f.act) d.stance = 'wide';
    const act = f.act;
    if (act && f.st === 'attack') {
      const { tell, a: A } = act, left = tell.strikeAt - fight.time;
      // what is thrown leaves the hand at the lock, long before it goes off
      const u = A.ground ? (left > A.lock! ? 1 - (left - A.lock!) / (A.wind - A.lock!) : Math.min(2, 1 + (A.lock! - left) / 0.8)) : tell.struck || left <= 0 ? 1 + clamp(act.t / Math.max(0.3, A.recover), 0, 1) : tellProgress(tell, fight.time);
      d.blow = { id: look?.as ?? A.id, u };
      d.spent ||= !!A.ground && left <= A.lock!;
    }
    cloth.flash = since < 0.05 ? 0.22 : 0;
    body.draw(d, dt, cloth);
    // ---- what he aims, and what he threw
    if (look?.line) this.line(body.tip, look.line, look.hot ? 0.035 : 0.014, look.hot ? 0xffd0b0 : 0xff2a1c), this.ball(look.line, look.hot ? 0.16 : 0.09, 0xff5a3c);
    const g = (f.mind as Thrown | null)?.ball;
    if (g) {
      const k = clamp(g.t / g.air, 0, 1), left = act ? act.tell.strikeAt - fight.time : 0, lit = k < 1 || Math.sin(18 / Math.max(0.12, left)) > 0;
      const at = { x: g.from.x + (g.to.x - g.from.x) * k, y: g.from.y + (g.to.y + 0.09 - g.from.y) * k + Math.sin(k * Math.PI) * 2.2, z: g.from.z + (g.to.z - g.from.z) * k };
      this.ball(at, 0.17, 0xc2a24a, cloth); this.ball({ ...at, y: at.y + 0.09 }, lit ? 0.12 : 0.05, lit ? 0xff3a1e : 0x5a1208);
    }
    // a flame: from the end of the lance as far as it burns, wider and redder as it goes
    if (kind === 'torch' && look?.k) for (let i = 0; i < 90; i++) {
      // streaks, not smoke: thin and blue-white where they leave the lance, wide apart and red where they end
      const h = Math.sin(i * 78.2) * 43758.5, a = (h - Math.floor(h) - 0.5) * 0.62, u = (i * 0.381 + fight.time * 3.1) % 1, l = 1.35 + u * 2.7, long = 0.35 + u * 0.75, dx = n * Math.cos(a) + c * Math.sin(a), dz = c * Math.cos(a) - n * Math.sin(a), y = f.pos.y + 0.98 + Math.sin(i * 5.3) * 0.34 * u + u * u * 0.22;
      this.line({ x: f.pos.x + dx * l, y, z: f.pos.z + dz * l }, { x: f.pos.x + dx * (l + long), y: y + 0.05 * u, z: f.pos.z + dz * (l + long) }, 0.02 + u * (1 - u) * 0.13, u < 0.18 ? 0xcfe6ff : u < 0.45 ? 0xffe08a : u < 0.75 ? 0xffa03a : 0xe04a1a);
    }
    // an engine behind its bars, white where it is hottest, and the steam when it has to blow
    if (body.fire && f.alive) {
      const hot = Math.min(1, (look?.hot ?? 0.3) + (look?.spent ? Math.sin(fight.time * 15) * 0.14 : 0)), hue = this.tint.set(0x8c2410).lerp(this.amber, Math.max(0, hot)).getHex();
      for (let i = 0; i < 6; i += 2) this.line(body.fire[i], body.fire[i + 1], 0.09 + hot * 0.05, hue);
      if (look?.spent) for (let i = 0; i < 30; i++) {
        const u = (i * 0.381 + fight.time * 1.15) % 1, at = body.fire[2 + (i & 1)], a = Math.sin(i * 12.7) * 0.5, l = 0.12 + Math.sqrt(u) * 1.25, big = (0.1 + u * 0.5) * (u > 0.72 ? (1 - u) / 0.28 : 1) * (0.8 + 0.3 * Math.sin(i * 3.3));
        this.ball({ x: at.x + (c * Math.sin(a) - n * Math.cos(a)) * l, y: at.y + u * u * 1.9 + Math.sin(i * 5.1) * 0.16, z: at.z - (n * Math.sin(a) + c * Math.cos(a)) * l }, big, u < 0.16 ? 0xffdcae : i % 3 ? 0xe3e7e8 : 0xd2d8da);
      }
    }
    // the hook on its line
    if (kind === 'hookman' && look?.spent) for (const x of fight.shots.live) if (x.by === f) this.line(body.tip, x.p, 0.03, 0x2c2a26, cloth);
    if (kind === 'hookman' && look?.stance === 'rag') this.ball({ x: body.tip.x, y: body.tip.y - 0.12, z: body.tip.z }, 0.2, 0xff2a1c);
    // the watcher's lamp: the beam, and the round of light it makes, which reddens as it is getting sure
    if (look?.spot) {
      const hot = look.hot ?? 0, hue = this.tint.set(0xfff0b8).lerp(this.red, hot).getHex(), at = look.spot;
      this.line(body.tip, at, 0.03 + hot * 0.03, hue);
      for (let i = 0; i < 24; i++) { const u = (i / 24) * Math.PI * 2, v = ((i + 1) / 24) * Math.PI * 2, r = 1.5; this.line({ x: at.x + Math.cos(u) * r, y: at.y + 0.05, z: at.z + Math.sin(u) * r }, { x: at.x + Math.cos(v) * r, y: at.y + 0.05, z: at.z + Math.sin(v) * r }, i / 24 < hot ? 0.13 : 0.06, i / 24 < hot ? 0xff3a1e : hue); }
    }
    // ---- how much of him is left
    if (!bars || !f.awake || !f.alive || f.yielded || f.hp >= f.maxHp) return;
    const w = 0.8, y = f.pos.y + f.kind.height + 0.34, yaw = Math.atan2(eye.x - f.pos.x, eye.z - f.pos.z), share = f.hp / f.maxHp;
    q.setFromAxisAngle(b.set(0, 1, 0), yaw);
    light.add('box', m.compose(a.set(f.pos.x, y, f.pos.z), q, s.set(w, 0.055, 0.01)), 0x14171b);
    light.add('box', m.compose(a.set(f.pos.x - Math.cos(yaw) * w * (1 - share) / 2 + Math.sin(yaw) * 0.012, y, f.pos.z + Math.sin(yaw) * w * (1 - share) / 2 + Math.cos(yaw) * 0.012), q, s.set(w * share, 0.035, 0.01)), 0xe8e2d2);
  }
}
