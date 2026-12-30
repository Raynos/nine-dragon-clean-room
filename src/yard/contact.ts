// What is seen where a blow lands, for any fight and any page: sparks where metal meets metal, blood where an edge meets a man,
// dust where a man meets the floor, what is shot or thrown, and a brief light on the fighters. One place for it, as combat/feel.ts is for the
// camera. Add `group` to the scene and call `update` once a picture.
import * as THREE from 'three/webgpu';
import type { Footfall } from '../audio/body-sounds';
import type { Vec } from '../core/hook';
import type { Fight } from '../combat/fight';
import type { WallStrike } from '../combat/events';
import { cuts, type Reaction } from '../combat/hurt';
import { struckSurface } from '../combat/impact';
import { Deck } from '../move/deck';
import { Bits, type Scrape } from './effects';
import { Fire } from './fire';
import { Flying } from './flying';

/** Duration in seconds, reach in metres and peak in candela. */
const GLOW = .098, FAR = 4.5, BRIGHT = 3.8;
type Edge = readonly [THREE.Vector3, THREE.Vector3];

/** Only cut a groove if both ends would land on the same fixed face.
 * Moving cars, cloth, thin edges and gaps still throw fragments. */
function roomForCut(phys: Fight['phys'], { at, normal, floor, fixture, score }: WallStrike, stroke:Scrape): boolean {
  if (score !== undefined) return !!score;
  if (fixture || floor === 'wet' || floor === 'dirt' || Math.abs(normal.y) > .001) return false;
  const { x, z } = normal;
  if (x*x+z*z < .999) return false;
  const end = (s: number) => {
    const hit = phys.cast(at.x + .03*x + s*z*stroke.along, at.y + s*stroke.up,
      at.z + .03*z - s*x*stroke.along, -x, 0, -z, .04);
    return hit && Math.abs(hit.t-.03) < .002 && hit.canvas == null ? hit.collider : null;
  };
  // Brass posts and rails have a generous clearance box around the
  // metalwork. Only leave a visible gouge on broad sheet metal.
  const span = floor === 'metal' ? .22 : .098;
  const start = end(-span);
  return !!start?.parent()?.isFixed() && start === end(span);
}

export class Contact {
  readonly group = new THREE.Group();
  readonly bits = new Bits();
  deck: Deck | null = null;
  /** Water held by the moving surface, from the same source as boot sounds. */
  water?: (at: Vec, deck: Deck) => number;
  /** the lamp of the flash, for a place that wants it in its scene before anybody fights there: one lamp more, and three.js writes every shader of the scene again */ static lamp(): THREE.PointLight { return new THREE.PointLight(0xffd9a0, 0, FAR, 2); }
  private age = GLOW;
  private peak = 0;
  private clang: { at: Vec; dx: number; dz: number; floor: number; roof?: Deck } | null = null;
  private readonly flying: Flying; private readonly fire: Fire;
  private readonly struck: { wall:WallStrike; floor:number; roof?:Deck; direction:number }[] = [];
  private readonly previous: Edge = [new THREE.Vector3(),new THREE.Vector3()];
  private cutting = false;
  /** `light`: Contact.lamp(), which stands in the scene already */
  constructor(private readonly fight: Fight, private readonly light: THREE.PointLight = Contact.lamp()) {
    // (always in the scene and dark: a light that comes and goes would have every material made anew)
    this.flying = new Flying(fight, (at, k) => { this.flash(at, k); }); this.fire = new Fire(fight, (at, k) => { this.flash(at, k); }); this.group.add(this.bits.mesh, this.flying.group, this.fire.group); if (!light.parent) this.group.add(light);
    const { bits } = this, hero = fight.hero;
    fight.on((e) => {
      const me = hero.pos;
      switch (e.type) {
        case 'rail_hit':
          if (e.wet > 0) bits.shed(e.at, e.dx, e.dz, e.wet * Math.min(1, e.speed / 7), e.deck);
          break;
        case 'deck_step':
          if (e.wet > 0 && e.foe.nav instanceof Deck) {
            const strength = Math.min(.39, .09 + e.speed * .053);
            bits.splash(e.at, e.foe.facing, strength * e.wet, e.foe.nav, e.side);
          }
          break;
        case 'deck_impact':
          if (e.wet > 0 && e.foe.nav instanceof Deck) {
            bits.splash(e.at, e.foe.facing, e.wet * Math.min(1, e.speed / 21), e.foe.nav);
          }
          break;
        case 'hit': {
          const { hit: h } = e, across = h.move === 'cut' || h.move === 'draw cut' ? 1 : h.move === 'back cut' ? -1 : 0;
          const surface = struckSurface(h.foe), floor = h.foe.pos.y, roof = h.foe.nav instanceof Deck ? h.foe.nav : undefined;
          // (thrown the way the edge went: across him for a cut, straight on for a thrust)
          const dx = h.dx * (across ? 0.45 : 1) + h.dz * across * 0.9, dz = h.dz * (across ? 0.45 : 1) - h.dx * across * 0.9, off = h.blocked ? 0.75 : 0.18, at = { x: h.at.x - h.dx * off, y: h.at.y, z: h.at.z - h.dz * off }; // (steel meets steel an arm's length in front of whoever held it up, not in his chest)
          if (h.blocked) {
            this.clang = null;
            bits.sparks(at, -h.dx, -h.dz, 14, floor, roof);
            this.flash(at, .7);
          } else if (h.weapon !== 'hook' && h.weapon !== 'firework') {
            if (surface === 'machine') {
              bits.sparks(at, -dx, -dz, h.heavy || h.killed ? 17 : 10, floor, roof, .9);
              this.flash(at, .42);
            } else if (surface === 'plate' && !h.behind) {
              bits.sparks(at, dx, dz, h.heavy ? 6 : 4, floor, roof, .53);
              if (h.heavy || h.killed) bits.blood(at, dx, dz, h.killed ? 7 : 3, floor, roof);
            } else bits.blood(at, dx, dz, h.killed ? 24 : h.heavy ? 18 : 9, floor, roof);
          }
          break;
        }
        case 'parry': {
          const nav = e.tell.foe.nav, hard = e.precise && e.near;
          bits.sparks(e.at, Math.sin(hero.facing), Math.cos(hero.facing), hard ? 24 : 16, me.y, nav instanceof Deck ? nav : undefined, hard ? 1.2 : .95);
          this.flash(e.at, hard ? 1.25 : .85);
          break;
        }
        // A guard calls out the clang just before the actual hit. Keep
        // the estimate only if no better contact arrives in this picture.
        case 'clang': {
          const roof = this.deck?.on(me) ? this.deck : undefined;
          if (e.wall) {
            // The sound and shock start on the combat tick. Emit fragments
            // this picture once the wrists and edge have been solved.
            const id = fight.fighter.act?.move.id;
            const direction = id==='back cut' ? 1 : id==='cut' || id==='draw cut' ? -1 : 0;
            this.struck.push({ wall:e.wall, floor:me.y, roof, direction });
            break;
          }
          const s = Math.sin(hero.facing), c = Math.cos(hero.facing);
          this.clang = { at: { x: me.x + s * .8, y: me.y + 1.2, z: me.z + c * .8 }, dx: -s, dz: -c, floor: me.y, roof };
          break;
        }
        case 'hurt': {
          // from the side the blow came in on, thrown the way it was going
          const at = { x: me.x - e.dx * 0.22, y: me.y + 1.2, z: me.z - e.dz * 0.22 };
          const roof = this.recoil(me, e.how, e.dx, e.dz);
          if (cuts(e.tell)) bits.blood(at, e.dx, e.dz, e.how === 'down' ? 18 : e.how === 'stagger' ? 10 : 5, me.y, roof);
          break;
        }
        // (what sort of place it was says what flies: src/kit/hazards.ts)
        case 'scathed': {
          const at = { x: me.x - e.dx * 0.25, y: me.y + (e.what === 'row' || e.what === 'plate' ? 0.1 : 1.1), z: me.z - e.dz * 0.25 };
          const roof = this.recoil(me, e.how, e.dx, e.dz);
          if (e.what === 'row') { bits.sparks(at, e.dx * 0.5, e.dz * 0.5, 26, me.y, roof); this.flash(at, 2); }
          else if (e.what === 'glass') bits.blood(at, e.dx, e.dz, 7, me.y, roof);
          break;
        }
        // On the car, actual planted feet displace water. A sword
        // movement alone cannot kick up street dust on clean sheet metal.
        case 'swing': if (hero.grounded && !this.deck?.on(me)) bits.dust(me, e.heavy ? 6 : 3); break;
      }
    });
  }
  /** The feet displace water sideways as the blow drives him back. A
   *  cut can fall on the metal even when the man is off his feet. */
  private recoil(me: Vec, how: Reaction, dx: number, dz: number): Deck | undefined {
    const roof = this.deck?.on(me) ? this.deck : undefined;
    if (how === 'flinch') return roof;
    if (!roof) this.bits.dust(me, how === 'down' ? 14 : 4);
    else {
      const at = roof.surface(me);
      if (at) this.bits.splash(at, Math.atan2(dx, dz), (this.water?.(at, roof) ?? 0) * (how === 'down' ? .81 : .43), roof);
    }
    return roof;
  }
  /** A mission can keep the car running while he walks on the platform.
   *  Only a sole supported by the roof should leave a mark moving with it. */
  step(e: Footfall): void {
    const { deck } = this;
    if (!e.wet || !deck) return;
    const at = deck.surface(e.pos);
    if (!at) return;
    const k = e.strength * (e.landing ? .9 : .48) * (this.water?.(at, deck) ?? 1);
    this.bits.splash(at, e.facing, k, deck, e.landing ? undefined : e.side);
  }
  /** once, when it stands in the scene: `dark` is the page's picture (look/dark.ts), `more` whatever else of a fight one sees through */
  clears(dark: { clear(m: THREE.Material): void } | null | undefined, ...more: THREE.Mesh[]): void { if (dark) for (const o of [this.group, ...more]) o.traverse((x) => { const m = (x as THREE.Mesh).material as THREE.Material | undefined; if (m?.transparent) dark.clear(m); }); }
  private flash(at: Vec, k: number): void {
    if (this.age === 0 && this.peak > BRIGHT * k) return;
    this.light.position.set(at.x, at.y, at.z);
    this.light.intensity = this.peak = BRIGHT * k;
    this.age = 0;
  }
  /** Find which part of the steel has touched, then follow that same
   * part back one picture. The trail starts halfway along the blade.
   * A strike near the guard needs the rest of the line behind it. */
  private motion({ at, normal:n }: WallStrike, edge:Edge|null, dt:number, direction:number): Scrape {
    if (this.cutting && edge && dt>0 && dt<.12) {
      const [a,b] = edge, [c,d] = this.previous;
      const x = b.x-a.x, y = b.y-a.y, z = b.z-a.z;
      const k = ((at.x-a.x)*x+(at.y-a.y)*y+(at.z-a.z)*z)/Math.max(.001,x*x+y*y+z*z);
      const u = Math.max(-1,Math.min(1,k));
      const dx = (1-u)*(a.x-c.x)+u*(b.x-d.x), dz = (1-u)*(a.z-c.z)+u*(b.z-d.z);
      const up = (1-u)*(a.y-c.y)+u*(b.y-d.y), along = n.z*dx-n.x*dz;
      const length = Math.hypot(along,up);
      if (length>.015) return { along:along/length, up:up/length, power:Math.min(1,length/(dt*21)) };
    }
    // A slow picture can contain both the wind-up and first contact.
    return direction ? { along:direction*.96, up:-.28, power:.55 } : { along:.98, up:.2, power:0 };
  }
  /** `dt` seconds of the game: the air is not held when the two of them are */
  update(dt: number, edge:Edge|null = null): void {
    if (this.struck.length) {
      for (const { wall, floor, roof, direction } of this.struck) {
        const stroke = this.motion(wall,roof ? null : edge,dt,direction);
        const k = this.bits.scrape(wall,floor,roomForCut(this.fight.phys,wall,stroke),stroke,roof);
        if (k) this.flash(wall.at,k);
      }
      this.struck.length = 0;
    }
    this.cutting = !!edge;
    if (edge) { this.previous[0].copy(edge[0]); this.previous[1].copy(edge[1]); }
    if (this.clang) {
      const { at, dx, dz, floor, roof } = this.clang;
      this.bits.sparks(at, dx, dz, 12, floor, roof);
      this.flash(at, .7);
      this.clang = null;
    }
    if (this.age < GLOW) {
      this.age += dt;
      this.light.intensity = this.age < GLOW ? this.peak * Math.exp(-29 * Math.max(0, this.age - .018)) : 0;
    }
    this.bits.update(dt); this.flying.update(dt); this.fire.update(dt);
  }
}
