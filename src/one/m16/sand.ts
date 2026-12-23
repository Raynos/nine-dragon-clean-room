// The room with the painted sun as it stands in the city: right behind the steel door over the Hanging Village (src/districts/steel-door), in the hollow of the rock, solid and
// drawn only while he is in it. Its beats (shore.ts) tell it in its own metres. No light is added to the city for it: the city lends it its
// sun, with the shadow map, and the light of its sky (zone/city/indoors.ts), and has both back as soon as he is out.
import * as THREE from 'three/webgpu';
import type { Mark } from '../../../pages/one/types';
import type { BoxCol } from '../../core/physics';
import { AT } from '../../districts/steel-door/where';
import { Set4 } from '../../look/hall/build';
import { Inside } from '../../zone/stories/inside';
import type { Tools } from '../../zone/stories/story';
import { AtDoor, Doorway } from '../m3/where';
import { ROOM, still, things, type Day } from './beach';

const mark = (x: number, z: number): Mark => ({ at: { x, y: 0.05, z }, facing: Math.PI });
/** where its zero lies: its door is 7.5 m behind the steel one, for the rock between them is the city's */
export const SAND = new Doorway({ x: AT.x - 31.5, y: AT.y, z: AT.z }, Math.PI / 2);
export const MARKS: Readonly<Record<string, Mark>> = { start: mark(0.8, 17.6), plates: mark(ROOM.plates.x + 0.6, 21.2), wheel: mark(ROOM.wheel.x, ROOM.wheel.z + 1.5) };
/** what is solid in there, in the city: its own floors and walls, and a wall in the hole he came in by, for behind it lies the city's rock */
export function solids(): BoxCol[] {
  const s = new Set4(); still(s); const { hx, z1 } = ROOM, half = SAND.out / 2;
  return [...s.solids, { x: 0, y: 2, z: z1 + 0.2, hx, hy: 3, hz: 0.2, tone: 'wall' as const }].map((b) => ({ ...b, ...SAND.to(b.x, b.y, b.z), rot: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) } }));
}

export class Sand {
  readonly at: AtDoor; readonly room: Inside; readonly day: Day;
  constructor(t: Tools) {
    const { game } = t.o; this.at = new AtDoor(game, SAND, MARKS, { id: 'beach' }); const all = new THREE.Group(), own = things(); this.day = own[0]!.userData.day as Day; all.add(...own); this.at.group.add(all); this.at.group.visible = false; /* (with everybody in it) */
    const shell = t.props.add((s) => { still(Object.assign(new Set4(), { shape: s })); }, SAND.at, SAND.out);
    this.room = new Inside(t, {
      sunless: true, shows: [this.at.group, shell], solids, holds: (p) => { const q = SAND.from(p); return Math.abs(q.x) < ROOM.hx + 1 && q.z > ROOM.z0 && q.z < ROOM.z1 + 1 && q.y > -3 && q.y < ROOM.high; },
      lamp: () => ({ at: SAND.to(0, 8, 0), power: 0, reach: 1 }), air: () => { const { colour: c, falls: k, sky, ground } = this.day.lit, h = game.hero.pos, p = SAND.from(h), { hangs } = this.day, d = SAND.dir(hangs.x - p.x * 0.3, hangs.z - p.z); return { sky, ground, sun: { colour: [c[0] * k, c[1] * k, c[2] * k], way: [d.x, Math.max(1.6, hangs.y) - 0.6, d.z] } }; },
      // (the first of them says that he is in here still: it goes with the lens)
      burns: () => { const p = game.camera.position; return [{ at: [p.x, p.y, p.z], colour: [1, 0.9, 0.75], power: 0 }]; },
    });
  }
  /** once a picture */
  draw(dt: number): void { this.at.follow(); if (this.room.on) this.day.draw(dt); }
  stop(): void { this.room.stop(); this.at.stop(); }
}
