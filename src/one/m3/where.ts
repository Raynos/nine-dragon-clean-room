// A doorway as the fights before it think of it: x along the sill, z out from it to where they come from, 0 in its middle on the ground. In the city it hangs in
// a wall that looks some other way, so all that has a place or a direction goes through here. With nothing said it lies at zero and looks along +z.
import * as THREE from 'three/webgpu';
import type { Beat, Game, Lens, Mark, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { as } from '../../zone/stories/as';

export class Doorway {
  private readonly s: number; private readonly c: number;
  /** `out`: the yaw of whoever stands in it and looks out */
  constructor(readonly at: Vec = { x: 0, y: 0, z: 0 }, readonly out = 0) { this.s = Math.sin(out); this.c = Math.cos(out); }
  /** a point of the city, seen from it */
  from(p: Vec): Vec { const { at, s, c } = this, x = p.x - at.x, z = p.z - at.z; return { x: x * c - z * s, y: p.y - at.y, z: x * s + z * c }; }
  /** and one of its own, in the city */
  to(x: number, y: number, z: number): Vec { const { at } = this, d = this.dir(x, z); return { x: at.x + d.x, y: at.y + y, z: at.z + d.z }; }
  /** a direction, or a speed */
  dir(x: number, z: number): { x: number; z: number } { const { s, c } = this; return { x: x * c + z * s, z: z * c - x * s }; }
}

/** The game as a doorway in the city sees it: its people and things hang in `group`, he and the lens are where they are from there, and what is said in its metres (a
 *  sound, a mark, where he is carried) lands where it belongs. The fight itself (`game.fight`, and its own `hero`) stays the city's. Once a picture: `follow()` */
export class AtDoor {
  readonly group = new THREE.Group(); readonly game: Game; private readonly eye = new THREE.PerspectiveCamera(); private readonly turn: THREE.Quaternion;
  constructor(private readonly of: Game, readonly door: Doorway, /** in its own metres */ readonly marks: Readonly<Record<string, Mark>> = {}, /** what this place answers itself: its name, what it shows */ own: Partial<Pick<Game, 'id' | 'show'>> = {}) {
    const { hero } = of, { group, eye } = this; group.position.set(door.at.x, door.at.y, door.at.z); group.rotation.y = door.out; this.turn = group.quaternion.clone().invert(); of.scene.add(group);
    const him = as(hero as unknown as Game, { get pos() { return door.from(hero.pos); }, get vel() { const v = hero.vel, d = door.from({ x: v.x + door.at.x, y: door.at.y, z: v.z + door.at.z }); return { x: d.x, y: v.y, z: d.z }; }, get facing() { return hero.facing - door.out; }, set facing(yaw: number) { hero.facing = yaw + door.out; }, carry: (to: Vec, turn: number) => { hero.carry(door.to(to.x, to.y, to.z), turn); }, teleport: (to: Vec, yaw?: number) => { hero.teleport(door.to(to.x, to.y, to.z), yaw === undefined ? undefined : yaw + door.out); } });
    this.game = as(of, {
      scene: group as unknown as THREE.Scene, camera: eye, hero: him as unknown as Game['hero'], marks, id: 'door', ...own,
      cityOf: (p: Vec) => { const q = door.to(p.x, p.y, p.z); return of.cityOf?.(q) ?? q; },
      put: (m: string | Mark) => { const k = typeof m === 'string' ? marks[m] : m; if (!k) throw new Error(`no such place at the door: ${String(m)}`); of.put({ ...k, at: door.to(k.at.x, k.at.y, k.at.z), facing: k.facing + door.out }); },
      sound: (id: string, at?: Vec) => { of.sound(id, at && door.to(at.x, at.y, at.z)); },
    });
  }
  follow(): void { const { eye, of: { camera }, door, turn } = this, p = door.from(camera.position); eye.copy(camera, false); eye.position.set(p.x, p.y, p.z); eye.quaternion.premultiply(turn); eye.updateMatrixWorld(true); }
  /** a lens of its own, for the page */
  shows(l: Lens | null | undefined): Lens | null { return l ? { ...l, eye: this.door.to(l.eye.x, l.eye.y, l.eye.z), look: { ...l.look, yaw: l.look.yaw + this.door.out } } : null; }
  /** A pose is told in this place's metres. One that is told in the city's already stands beside him as it is, and turned it would be drawn far away: on Yun's back he once hung 249 m off */
  private cityOwn(p: Vec): boolean { const h = this.of.hero.pos, far = (q: Vec): number => Math.hypot(q.x - h.x, q.y - h.y, q.z - h.z); return far(p) < 6 && far(this.door.to(p.x, p.y, p.z)) > 30; }
  /** a beat that knows nothing of the city: played in here, and its lens and the places it names are the page's again */
  tells(beat: Beat): Beat {
    const { door } = this, out = (p: Vec): Vec => ({ ...p, ...door.to(p.x, p.y, p.z) });
    return async (c) => {
      const p = await beat({ ...c, game: this.game, place: this.game }), own: Partial<Playing> = {};
      /* (some have a lens of their own only for a while: it is asked for anew each time) */ Object.defineProperty(own, 'lens', { enumerable: true, get: () => { const { lens } = p; return lens && ((dt: number) => this.shows(lens.call(p, dt))); } }); if (p.use) own.use = () => { const u = p.use!(); return u && { ...u, at: out(u.at) }; };
      if (p.body) own.body = (gone) => { const b = p.body!(gone); if (!b || this.cityOwn(b.pos)) return b; const { hookTarget: h, lookAt: l, contact: k } = b, v = door.dir(b.vel.x, b.vel.z); return { ...b, pos: out(b.pos), facing: b.facing + door.out, vel: { x: v.x, y: b.vel.y, z: v.z }, ...(h ? { hookTarget: out(h) } : {}), ...(l ? { lookAt: out(l) } : {}), ...(k ? { contact: { ...k, ...(k.left ? { left: { ...k.left, ...out(k.left) } } : {}), ...(k.right ? { right: { ...k.right, ...out(k.right) } } : {}), ...(k.stance ? { stance: out({ ...k.stance, y: 0 }) } : {}) } } : {}) }; };
      return Object.create(p, { ...Object.getOwnPropertyDescriptors(own), to: { get: () => { const to = (p as { to?: Vec | null }).to; return to && out(to); } } }) as Playing;
    };
  }
  stop(): void { this.group.removeFromParent(); }
}
/** the ground before Red Door's theatre, by how far out: its landing, five low steps, the terrace (m under the sill) */
export const onTerrace = (z: number): number => (z < 1.16 ? 0 : -Math.min(5, Math.ceil((z - 1.16) / 0.36 - 1e-6)) * 0.14);
