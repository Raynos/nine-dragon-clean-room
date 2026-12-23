// The small sounds of the district he is in, each from its own place, and what the bed under them is made of there. What is heard where is a table: src/districts/heard.ts.
import type { Vec } from '../../core/hook';
import { HEARD, type Hears } from '../../districts/heard';
import { call } from '../../sound/calls';
import { HERE } from '../../sound/city';
import type { Card } from '../city/district';
import type { Part } from '../open';
import { districtAt } from './districts';

/** s between two looks at where he is; m at which a call is half as loud, and from where on it isn't made at all */
const EVERY = .5, HALF = 9, FAR = 46;
/** a call close by, on the ambience's own bus; how much of it is left in a fight */ export const LOUD = .055, FIGHTS = .35;
/** of a district, or of the whole one it is a part of */
export const hearsOf = (card: Pick<Card, 'id' | 'partOf'> | null): Hears | null => (card ? HEARD[card.id] ?? (card.partOf ? HEARD[card.partOf] : null) ?? null : null);
/** how loud from there, and how far to one side */
export function from(at: Vec, eye: Vec, yaw: number): { left: number; pan: number } { const x = at.x - eye.x, z = at.z - eye.z, far = Math.hypot(x, at.y - eye.y, z); return { left: far > FAR ? 0 : 1 / (1 + (far / HALF) ** 2), pan: Math.max(-.8, Math.min(.8, (x * Math.cos(yaw) - z * Math.sin(yaw)) / Math.max(4, far))) }; }

export default {
  id: 'heard', places: ['city'],
  begin(o) {
    const { game } = o; let is: Card | null = null, wait = 0, now: Hears | null = null, waits: number[] = [];
    const next = (i: number): number => { const [, a, b] = now!.calls![i]!; return a + Math.random() * (b - a); };
    const looks = (): void => { is = districtAt(game.hero.pos, is) ?? is; const hears = hearsOf(is); if (hears === now) return; now = hears; HERE.bed = hears?.bed ?? null; /* (not all of them at once as he comes in) */ waits = (hears?.calls ?? []).map((_, i) => next(i) * Math.random()); };
    const rings = (i: number): void => {
      const to = o.audio?.into('ambience'); if (!to || !is) return; const [id, , , names, loud = 1] = now!.calls![i]!, { pos } = game.hero, all = (names ?? []).flatMap((n) => is!.spots[n]?.at ?? []), near = all.sort((a, b) => Math.hypot(a.x - pos.x, a.y - pos.y, a.z - pos.z) - Math.hypot(b.x - pos.x, b.y - pos.y, b.z - pos.z))[0], turn = Math.random() * 6.28, off = 7 + Math.random() * 9;
      const { left, pan } = from(near ?? { x: pos.x + Math.sin(turn) * off, y: pos.y + 1 + Math.random() * 3, z: pos.z + Math.cos(turn) * off }, game.cam.eye, game.cam.look.yaw), v = LOUD * loud * left * (o.fight.fighting ? FIGHTS : 1); if (v < .0015) return;
      const side = to.ctx.createStereoPanner(); side.pan.value = pan; side.connect(to.to); const end = call(to.ctx, side, id, to.ctx.currentTime + .02, v); setTimeout(() => side.disconnect(), (end - to.ctx.currentTime + .3) * 1000);
    };
    looks();
    return {
      tick(dt) { if ((wait -= dt) <= 0) { wait = EVERY; looks(); } waits.forEach((_, i) => { if ((waits[i]! -= dt) > 0) return; waits[i] = next(i); if (!HERE.low) rings(i); }); },
      end() { HERE.bed = null; },
    };
  },
} satisfies Part;
