// People in the city, as far as the game needs them: where each stands now, and the walk to where the story wants
// them next. They are no bodies in the physics: nobody can be pushed off a ledge, and nobody blocks a lane.
import type { Vec } from '../core/hook';
import { angDiff } from '../core/rng';
import type { Nav, Way } from '../foes/nav';
import { pathLength } from '../foes/nav';
import { M } from '../metrics';
import type { QuestLog } from '../quests/log';
import { PEOPLE, type Person, type PersonId } from '../quests/people';
import { groundOf, known } from './where';

const PACE = 3.6;
/** somebody who has to be elsewhere and has no way there goes when the hero is this far off (m) */
const UNSEEN = 28;
/** ... and does not wait longer than this for the hero to leave the place they are going to (s) */
const PATIENT = 6;
/** nobody walks further than this (m): a way across the city is not even looked for, it is a third of a second's work on a phone */
const FAR = 90;

export interface Body { person: Person; pos: Vec; facing: number; walking: boolean }

export class Folk {
  readonly bodies: Body[];
  private readonly to = new Map<PersonId, { at: string; way: Way[] | null; waited?: number }>();
  constructor(private readonly log: QuestLog, private readonly nav: Nav) {
    this.bodies = PEOPLE.map((person) => {
      const at = log.stands(person.id);
      this.to.set(person.id, { at, way: null });
      return { person, pos: this.spot(person.id, at), facing: 0, walking: false };
    });
  }
  /** where a scene has them, or left them: theirs until the story sends them on */
  put(id: PersonId, pos: Vec, facing: number): void { const b = this.of(id), t = this.to.get(id)!; b.pos = { ...pos }; b.facing = facing; t.at = this.log.stands(id); t.way = null; }
  of(id: PersonId): Body { return this.bodies.find((b) => b.person.id === id)!; }

  /** their own spot at a place: two people there stand beside each other, not in each other */
  private spot(id: PersonId, at: string): Vec {
    if (!known(at)) return { x: 0, y: -5000, z: 0 }; // (a District that is not built yet: they are nowhere)
    const c = groundOf(at, this.nav), n = PEOPLE.findIndex((p) => p.id === id);
    for (let r = 1.2; r < 3; r += 0.6) for (let i = 0; i < 8; i++) {
      const a = (n * 2.4 + i * 0.8), p = this.nav.nearest({ x: c.x + Math.sin(a) * r, y: c.y, z: c.z + Math.cos(a) * r }, 0.4);
      if (p && this.nav.lineClear(c, p)) return p;
    }
    return c;
  }
  tick(h: Vec): void {
    for (const b of this.bodies) {
      const id = b.person.id, at = this.log.stands(id), t = this.to.get(id)!, off = Math.hypot(b.pos.x - h.x, b.pos.y - h.y, b.pos.z - h.z);
      if (t.at !== at) {
        const goal = this.spot(id, at), way = off < UNSEEN && Math.hypot(goal.x - b.pos.x, goal.y - b.pos.y, goal.z - b.pos.z) < FAR ? this.nav.path(b.pos, goal) : null;
        t.at = at; t.waited = 0;
        t.way = way && pathLength(b.pos, way) < FAR && !way.some((w) => w.drop) ? way : null;
        if (!t.way) t.way = [];
      }
      b.walking = false;
      if (t.way?.length) {
        const w = t.way[0], dx = w.x - b.pos.x, dz = w.z - b.pos.z, d = Math.hypot(dx, dz), s = Math.min(d, PACE * M.tick);
        if (d < 0.1) { t.way.shift(); if (!t.way.length) t.way = null; continue; }
        const y = this.nav.nearest({ x: b.pos.x + (dx / d) * s, y: b.pos.y + ((w.y - b.pos.y) * s) / d, z: b.pos.z + (dz / d) * s }, 1.2)?.y ?? b.pos.y;
        b.pos = { x: b.pos.x + (dx / d) * s, y, z: b.pos.z + (dz / d) * s };
        b.facing += angDiff(b.facing, Math.atan2(dx, dz)) * 0.15;
        b.walking = true;
      } else {
        // no way there on foot: gone when nobody looks
        if (t.way) { const goal = this.spot(id, at); if (off > UNSEEN && (Math.hypot(goal.x - h.x, goal.y - h.y, goal.z - h.z) > 8 || (t.waited = (t.waited ?? 0) + M.tick) > PATIENT)) { b.pos = goal; t.way = null; } }
        if (off < 9) b.facing += angDiff(b.facing, Math.atan2(h.x - b.pos.x, h.z - b.pos.z)) * 0.08;
      }
    }
  }
}
