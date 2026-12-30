// The floor under each of his feet, for the drawn body alone. His capsule is round: on a stair it rests on an edge, up to a third of a metre over the
// tread that a foot is on, and both feet were drawn at that height. The animator (anim/animator.ts) sets feet on floors, bends the knees and lets the
// hips down by itself, once it is told where the floor is. Here it is told, with two rays a picture at most.
//
// On a level floor the answer is his own height to the last bit, so nothing changes there. It fades in and out over FADE.
import { G_PLATFORM, type Physics } from '../core/physics';
import type { GroundProbe, HeroState } from './state';

/** what a ray met: how far off, which way that face looks, and whether it is of something that stays where it is */
export interface Met { t: number; nx: number; ny: number; nz: number; stays: boolean }
export type Feels = (x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number) => Met | null;

/** s until his feet are wholly on the treads, or wholly off them */ export const FADE = 0.12;
/** rays a picture */ export const RAYS = 2; /** and so many places are remembered */ const KNOWN = 16; /** a foot on its way feels what is under it only while fewer than these are sent: where it is set down comes first */ const SPARE = 1; /** m: so much of the tread is behind the ball of a foot that goes up, and before that of one that goes down */ const BALL = 0.04;
/** m: a floor so far under his feet is one a foot goes down to; so far over them, one it steps up to. Beyond that he stands at an edge, or before a crate. On his way up or down a stair a foot is a stride ahead of him or behind: that much of the climb more */
const LOW = 0.42, HIGH = 0.3, STRIDE = 0.65;
/** m: walking, that much further down: his body is on its way there */ const AHEAD = 0.16, /** (and so far ahead a tread is looked for: a runner has to know it well before he lands) */ SOONER = 0.95; /** (rise over run, s, s) how steep a stair is taken to be before he is on it; how long before its edge he begins to go down; and how long that takes him */ const PITCH = 0.6, BEFORE = 0.16, TAKES = 0.2;
/** less climb than this is a level floor */ const LEVEL = 0.03;
/** (rise over run, m) before he is on a stair up: how steep the line to a tread may be that a foot goes to at once, and how far before it there has to be one lower down, or it is a crate */ const UPWARD = 0.85, LOWER = 0.35;
/** m: this near his own height it is the floor he stands on */ const SAME = 0.012;
/** m and s: a foot that has stayed where it was is not asked for again */ const STILL = 0.004, KEEPS = 0.5;
/** m: from the ball of his foot to the back of the heel, and to the tip of the boot; how high over the tread the step behind or before it is felt for; the furthest a foot is moved for it */
const HEEL = 0.19, TOE = 0.1, SHIN = 0.07, MOST = 0.15;
/** m: standing, a tread deeper than this is out of his reach, and he sets that foot nearer: so far at a time, and so far at most */
const DEEP = 0.32, NEARER = 0.07, NEAREST = 0.21;

/** a place a foot was asked for. `h`: its floor, null: none to stand on. `felt`: the ways a step was felt for; `by`: how far the foot goes for it, along his facing */
interface Known { x: number; z: number; y: number; h: number | null; nx: number; ny: number; nz: number; at: number; felt: number; by: number; /** m nearer to him that the foot goes, for a tread within his reach */ near: number; /** when it was last wanted */ used: number; /** it is a tread of a stair he goes up, and no crate */ stair: boolean }

export class Treads {
  /** how much of it there is now, 0 to 1 */ on = 0;
  /** rays sent in this picture */ rays = 0;
  private time = 0; private readonly known: Known[] = [];
  private x = 0; private y = 0; private z = 0; private seen = false; private climb = 0; private ux = 0; private uz = 0; private low = LOW; private speed = 0; /** the way down that he sees before him, and how far he has given in to it */ private sees = false; private soon = 0; private stands = true; private steps = -9;
  private readonly probe: GroundProbe;
  constructor(private readonly feels: Feels) {
    this.probe = Object.assign((x: number, z: number, y: number): number => this.floor(x, z, y), {
      plant: (x: number, z: number, y: number, yaw: number) => this.clear(x, z, y, yaw),
      rise: (): number => { const c = this.goes; return Math.abs(c) < LEVEL ? 0 : c * this.on; },
      tilt: (x: number, z: number, yaw: number): number => this.tilt(x, z, yaw),
      under: (x: number, z: number, y: number, near = 0.02): number | null => this.under(x, z, y, near),
    });
  }
  /**
   * Once a picture, before the body. `may`: he is on his own feet and nobody else says how he stands. Gives the body its floor, or null: as if all
   * were level, which is also what it gets on a floor that is.
   */
  for(dt: number, st: HeroState, may: boolean): GroundProbe | null {
    this.rays = 0; this.time += dt;
    const { x, y, z } = st.pos, dx = x - this.x, dy = y - this.y, dz = z - this.z, went = Math.hypot(dx, dz);
    // (how steep the way goes, from the way he went: a ray before him and one behind him would be two more)
    // (and where he may not, he is in a fight or on a lift: how that goes up and down says nothing of a stair)
    if (!this.seen || !may || went > 1 || Math.abs(dy) > 0.6) { this.climb = 0; this.known.length = 0; }
    else if (went > 1e-4) { this.ux = dx / went; this.uz = dz / went; this.climb += (Math.max(-1.2, Math.min(1.2, dy / went)) - this.climb) * (1 - Math.exp(-went / 0.35)); }
    this.x = x; this.y = y; this.z = z; this.stands = st.vel.x * st.vel.x + st.vel.z * st.vel.z < 0.1; this.low = LOW + (this.stands ? 0 : AHEAD);
    this.speed = Math.hypot(st.vel.x, st.vel.z);
    this.soon = this.sees && this.speed > 0.3 ? Math.max(-PITCH, this.soon - (dt * PITCH) / TAKES) : Math.min(0, this.soon + (dt * PITCH) / TAKES); this.sees = false;
    const free = may && st.grounded && st.mode === 'move' && !st.action && !st.clip && !st.blow && !st.load && !st.pole && !st.contact && !st.carried;
    this.on = Math.max(0, Math.min(1, this.on + (free ? dt : -dt) / FADE));
    // Keep the grade across a single skipped tread. After a whole
    // flight the angle of his descent says nothing about the landing.
    this.seen = this.on > 0;
    if (!this.seen) this.soon = 0;
    return this.on > 0 && st.grounded ? this.probe : null;
  }
  /** how steep his way is: as he has come, or as he is about to go down */
  private get goes(): number { return this.soon < 0 ? Math.min(this.climb, this.soon) : this.climb; }
  private find(x: number, z: number, near: number): Known | null {
    let best: Known | null = null, least = near;
    for (const k of this.known) { const d = Math.hypot(k.x - x, k.z - z); if (d < least) { least = d; best = k; } }
    if (best) best.used = this.time;
    return best;
  }
  private fresh(): Known {
    const k: Known = { x: 0, z: 0, y: 0, h: null, nx: 0, ny: 1, nz: 0, at: 0, felt: 0, by: 0, near: 0, used: this.time, stair: false };
    // (the one longest not asked for makes room: a foot that stood there was forgotten in the middle of its stance, and sank to the tread below)
    if (this.known.length < KNOWN) this.known.push(k); else { let old = 0; for (let i = 1; i < KNOWN; i++) if (this.known[i].used < this.known[old].used) old = i; this.known[old] = k; }
    return k;
  }
  private floor(x: number, z: number, y: number): number {
    // (his own middle: the cloth asks for it, and there he is where he is)
    if (Math.abs(x - this.x) + Math.abs(z - this.z) < 1e-6) return y;
    // (a foot still on its way, further along the stair than he can reach yet: about so high, by the way he has come)
    const goes = this.goes, more = Math.abs(goes) * STRIDE, along = (x - this.x) * this.ux + (z - this.z) * this.uz, about = y + (more > 0.1 ? goes * along * this.on : 0);
    if (Math.abs(about - y) > Math.abs(goes) * SOONER + 0.1) return about;
    let k = this.find(x, z, STILL);
    if (!k || this.time - k.at > KEEPS || Math.abs(k.y - y) > 0.25) {
      if (this.rays < RAYS) k = this.ask(x, z, y, k); else k ??= this.find(x, z, 0.12);
    }
    if (!k) return about;
    // (a stair down begins between him and there: where, by how deep it is there already)
    if (!this.stands && this.climb < 0.1 && k.h !== null && along > 0.3 && k.h < y - 0.12 && k.h > y - along) {
      const edge = along - (y - k.h) / PITCH;
      if (edge < this.speed * BEFORE) {
        // A flying stride can see a beam a metre below and beyond a
        // rail. Check the way to a distant first tread at knee height.
        // If both rays are spent, the first step can wait a picture.
        if (this.climb > -LEVEL && k.h < y - this.low && this.soon === 0) {
          if (this.rays >= RAYS) return y;
          this.rays++;
          const dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz);
          if (this.feels(this.x, this.y + LOW, this.z, dx/d, 0, dz/d, d)) return y;
        }
        this.sees = true;
      }
    }
    if (k.h === null || Math.abs(k.h - y) < SAME) return y;
    // (once a tread, always one: on a landing, with no ray left to look again, the second tread of the next stair was a crate all at once, and he trod through it)
    if (k.h > y + HIGH + more && !k.stair && !this.same(k)) { const stair = k.h < y + this.upTo(x, z) ? this.flight(x, z, y, k.h) : false; if (!stair) return /* (in the middle of a stair it is no crate either: a tread a finger too high for that was level floor for one picture) */ stair === null || goes > 0.3 ? about : y; }
    k.stair = !this.stands && k.h > y + SAME;
    return k.h < y - this.low - more ? y : y + (k.h - y) * this.on;
  }
  /** The floor where a foot in its stride is just now, if a ray is left in this picture; null: not known, or none a foot goes over */
  private under(x: number, z: number, y: number, near: number): number | null {
    const k = this.find(x, z, near) ?? (this.rays < (this.goes < 0 ? RAYS : SPARE) ? this.ask(x, z, y, null) : null);
    return !k || k.h === null || this.on < 1 || Math.abs(k.h - y) > 0.9 ? null : k.h;
  }
  /** Is it the same tread as one beside it that is known to be of a stair? */
  private same(k: Known): boolean { for (const o of this.known) if (o.stair && o.h !== null && k.h !== null && Math.abs(o.h - k.h) < SAME && Math.hypot(o.x - k.x, o.z - k.z) < LOWER) return true; return false; }
  /** m: how much higher than he stands a tread before him may be */
  private upTo(x: number, z: number): number { return this.stands ? 0 : UPWARD * ((x - this.x) * this.ux + (z - this.z) * this.uz); }
  /** Is there a tread between that one and him, lower than it and higher than he? (He came to a stair with a long step from the landing: its third tread was taken for a crate, the foot went through the first two and up.) Null: not known yet */
  private flight(x: number, z: number, y: number, h: number): boolean | null {
    const bx = x - this.ux * LOWER, bz = z - this.uz * LOWER, k = this.find(bx, bz, 0.05) ?? (this.rays < RAYS ? this.ask(bx, bz, y, null) : null);
    return k && k.h !== null && k.h > y + 0.05 && k.h < h - 0.05;
  }
  private ask(x: number, z: number, y: number, over: Known | null): Known {
    this.rays++;
    const more = Math.abs(this.goes) * STRIDE, high = Math.max(HIGH + more, this.upTo(x, z)), from = y + high + 0.05, hit = this.feels(x, from, z, 0, -1, 0, high + this.low + more + (this.stands ? 0.1 : 0.6));
    const k = over ?? this.fresh(); k.x = x; k.z = z; k.y = y; k.at = this.time;
    // (begun inside something: a wall or a rail beside him, and no floor. And what moves carries him itself)
    if (!hit || hit.t < 1e-3 || !hit.stays || hit.ny < 0.6) { k.h = null; k.nx = k.nz = 0; k.ny = 1; } else { k.h = from - hit.t; k.nx = hit.nx; k.ny = hit.ny; k.nz = hit.nz; }
    return k;
  }
  /** Where a foot meant for (x, z) goes, so that neither its heel stands in the step behind it nor its toes in the one before it. Null: where it was meant to */
  private clear(x: number, z: number, y: number, yaw: number): { x: number; z: number } | null {
    this.floor(x, z, y); const k = this.find(x, z, STILL); if (!k || k.h === null || k.ny < 0.9999) return null;
    if (this.stands && k.h < y - DEEP) {
      const dx = this.x - x, dz = this.z - z, l = Math.hypot(dx, dz);
      for (;;) {
        if (k.near) {
          const at = { x: x + (dx / l) * k.near, z: z + (dz / l) * k.near }; this.floor(at.x, at.z, y); const n = this.find(at.x, at.z, STILL);
          if (!n) return at; /* (not asked yet: in the next picture) */ if (n.h !== null && n.h >= y - DEEP) return this.clear(at.x, at.z, y, yaw) ?? at;
        }
        // (nothing nearer either: he stands at an edge)
        if (k.near + NEARER > Math.min(NEAREST, l)) return null;
        k.near += NEARER;
      }
    }
    // (a level floor has no steps, and nothing is felt for)
    if (Math.abs(k.h - y) >= SAME) this.steps = this.time; else if (this.time - this.steps > 1) return null;
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    // (going up it is the toes, going down the heel; standing first the one, then the other)
    for (const [bit, way, long, may] of [[1, -1, HEEL, this.climb < 0.15], [2, 1, TOE, this.climb > -0.15]] as const) {
      if (!may || k.felt & bit || k.by || this.rays >= RAYS) continue;
      this.rays++; k.felt |= bit; const hit = this.feels(x, k.h + SHIN, z, sin * way, 0, cos * way, long);
      // (it may touch it already: inside of it he can't be, there the floor would have been higher)
      if (hit && hit.stays) k.by = -way * Math.min(MOST, long - hit.t);
    }
    // (and the ball itself not on the very edge: it slipped down a step in the picture after)
    const edge = this.goes > 0.1 || k.h > y + 0.1 ? -BALL : this.goes < -LEVEL ? BALL : 0;
    if (!k.by && !this.stands && edge && !(k.felt & 4) && this.rays < RAYS) {
      k.felt |= 4; const b = this.find(x + sin * edge, z + cos * edge, 0.005) ?? this.ask(x + sin * edge, z + cos * edge, y, null);
      if (b.h !== null && b.h < k.h - 0.05) k.by = -edge * 1.25;
    }
    if (!k.by) return null;
    const to = { x: x + sin * k.by, z: z + cos * k.by };
    // (it is the same tread still)
    if (!this.find(to.x, to.z, STILL)) Object.assign(this.fresh(), { ...k, x: to.x, z: to.z, felt: 7, by: 0, near: 0 });
    return to;
  }
  /** how far a foot there is turned down at the toes (rad), looking along `yaw` */
  private tilt(x: number, z: number, yaw: number): number {
    const k = this.find(x, z, 0.02); if (!k || k.h === null || k.ny > 0.9999) return 0;
    return Math.atan((k.nx * Math.sin(yaw) + k.nz * Math.cos(yaw)) / k.ny) * this.on;
  }
}

/** Gives a body its treads for good. `may`: is he on his own feet now, with nobody else saying how he stands? */
export function onTreads(body: { ground: GroundProbe | null; update(dt: number, st: HeroState): void }, phys: Pick<Physics, 'cast'>, may: () => boolean): Treads {
  const treads = new Treads((x, y, z, dx, dy, dz, max) => {
    const hit = phys.cast(x, y, z, dx, dy, dz, max); if (!hit) return null;
    return { t: hit.t, nx: hit.nx, ny: hit.ny, nz: hit.nz, stays: !((hit.collider.collisionGroups() >>> 16) & G_PLATFORM) };
  });
  const update = body.update.bind(body);
  body.update = (dt, st) => { body.ground = treads.for(dt, st, may()); update(dt, st); };
  return treads;
}
