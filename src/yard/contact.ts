// What is seen where a blow lands, for any fight and any page: sparks where metal meets metal, blood where an edge meets a man,
// dust where a man meets the floor, what is shot or thrown, and a light that is there for three pictures. One place for it, as combat/feel.ts is for the
// camera. Add `group` to the scene and call `update` once a picture.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import type { Fight } from '../combat/fight';
import { cuts } from '../combat/hurt';
import { Deck } from '../move/deck';
import { Bits } from './effects';
import { Fire } from './fire';
import { Flying } from './flying';

/** the light of steel on steel: so many pictures long, falling off by `FAR` metres (candela at its first picture) */
const PICTURES = 3, FAR = 4.5, BRIGHT = 3;

export class Contact {
  readonly group = new THREE.Group();
  readonly bits = new Bits();
  /** the lamp of the flash, for a place that wants it in its scene before anybody fights there: one lamp more, and three.js writes every shader of the scene again */ static lamp(): THREE.PointLight { return new THREE.PointLight(0xffd9a0, 0, FAR, 2); }
  private pictures = 0; private readonly flying: Flying; private readonly fire: Fire;
  /** `light`: Contact.lamp(), which stands in the scene already */
  constructor(fight: Fight, private readonly light: THREE.PointLight = Contact.lamp()) {
    // (always in the scene and dark: a light that comes and goes would have every material made anew)
    this.flying = new Flying(fight, (at, k) => { this.flash(at, k); }); this.fire = new Fire(fight, (at, k) => { this.flash(at, k); }); this.group.add(this.bits.mesh, this.flying.group, this.fire.group); if (!light.parent) this.group.add(light);
    const { bits } = this, hero = fight.hero;
    fight.on((e) => {
      const me = hero.pos;
      switch (e.type) {
        case 'hit': {
          const { hit: h } = e, across = h.move === 'cut' || h.move === 'draw cut' ? 1 : h.move === 'back cut' ? -1 : 0;
          // (thrown the way the edge went: across him for a cut, straight on for a thrust)
          const dx = h.dx * (across ? 0.45 : 1) + h.dz * across * 0.9, dz = h.dz * (across ? 0.45 : 1) - h.dx * across * 0.9, off = h.blocked ? 0.75 : 0.18, at = { x: h.at.x - h.dx * off, y: h.at.y, z: h.at.z - h.dz * off }; // (steel meets steel an arm's length in front of whoever held it up, not in his chest)
          if (h.blocked) { bits.sparks(at, -h.dx * 0.4, -h.dz * 0.4, 14, h.foe.pos.y); this.flash(at, 0.7); }
          else if (h.weapon !== 'hook') bits.blood(at, dx, dz, h.killed ? 26 : h.heavy ? 20 : 9, h.foe.pos.y, h.foe.nav instanceof Deck ? h.foe.nav : undefined);
          break;
        }
        case 'parry': bits.sparks(e.at, Math.sin(hero.facing) * 0.2, Math.cos(hero.facing) * 0.2, 18, me.y); this.flash(e.at, 1); break;
        case 'clang': { const s = Math.sin(hero.facing), c = Math.cos(hero.facing), at = { x: me.x + s * 0.8, y: me.y + 1.2, z: me.z + c * 0.8 }; bits.sparks(at, -s * 0.4, -c * 0.4, 12, me.y); this.flash(at, 0.7); break; }
        case 'hurt': {
          // from the side the blow came in on, thrown the way it was going
          const at = { x: me.x - e.dx * 0.22, y: me.y + 1.2, z: me.z - e.dz * 0.22 };
          if (cuts(e.tell)) bits.blood(at, e.dx, e.dz, e.how === 'down' ? 18 : e.how === 'stagger' ? 10 : 5, me.y);
          if (e.how === 'down') bits.dust(me, 14); else if (e.how === 'stagger') bits.dust(me, 4);
          break;
        }
        // (what sort of place it was says what flies: src/kit/hazards.ts)
        case 'scathed': {
          const at = { x: me.x - e.dx * 0.25, y: me.y + (e.what === 'row' || e.what === 'plate' ? 0.1 : 1.1), z: me.z - e.dz * 0.25 };
          if (e.what === 'row') { bits.sparks(at, e.dx * 0.5, e.dz * 0.5, 26, me.y); this.flash(at, 2); }
          else if (e.what === 'glass') bits.blood(at, e.dx, e.dz, 7, me.y);
          if (e.how !== 'flinch') bits.dust(me, e.how === 'down' ? 14 : 4);
          break;
        }
        case 'swing': if (hero.grounded) bits.dust(me, e.heavy ? 6 : 3); break;
      }
    });
  }
  /** once, when it stands in the scene: `dark` is the page's picture (look/dark.ts), `more` whatever else of a fight one sees through */
  clears(dark: { clear(m: THREE.Material): void } | null | undefined, ...more: THREE.Mesh[]): void { if (dark) for (const o of [this.group, ...more]) o.traverse((x) => { const m = (x as THREE.Mesh).material as THREE.Material | undefined; if (m?.transparent) dark.clear(m); }); }
  private flash(at: Vec, k: number): void { this.light.position.set(at.x, at.y, at.z); this.light.intensity = BRIGHT * k; this.pictures = PICTURES; }
  /** `dt` seconds of the game: the air is not held when the two of them are */
  update(dt: number): void {
    if (this.pictures > 0) { if (this.pictures < PICTURES) this.light.intensity *= 0.55; this.pictures--; } else this.light.intensity = 0;
    this.bits.update(dt); this.flying.update(dt); this.fire.update(dt);
  }
}
