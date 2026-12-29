// The first black street as the city calls it when he comes near (src/zone/city/district.ts). What is drawn and solid is in shapes.ts, the lamps
// and the windows in lamps.ts, what was left behind in left.ts.
import type * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import { lines } from '../../look/light/lines';
import { bakeNoise } from '../../look/noise';
import { steamMesh } from '../../look/parts/steam';
import { fieldOf, type Lamp } from '../../foes/field';
import { away, type Asked, type Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { lampsOf } from '../../zone/people';
import { card } from './card';
import { river } from './gorge';
import { DOORS, Lights, MOST } from './lamps';
import { DOWN, HIGH, THEIRS, left } from './left';
import { CARRY, WATCHMAN } from './people';
import { sumpLamps } from './sump';
import { city } from './where';
import { LOOKOUTS, zone } from './zone';

/** the lamp at his belt: so far out to his left, forward, and so high (m) */
const HIP = { aside: 0.3, ahead: 0.12, up: 1.02 } as const, /** beside somebody's lamp he shades his own to this much; so near it, and so far off it has all its light (m) */ SHADED = { much: 0.35, near: 3, far: 7 } as const;
/** the lanterns from this one on are the walkers' (people.ts, CARRY); so long a lamp of the thieves stays out once their breaker has struck it, unless he stands by it himself (src/foes/field.ts) */
const OTHERS = DOWN.map((_, i) => i + 1).filter((k) => !(THEIRS as readonly number[]).includes(k)), WALKERS = DOWN.length + 1, /** the one on the ground in the eighth bay */ BAY = DOWN.findIndex(([n]) => n === 8) + 1;
export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const { prints: _, ...drawn } = await shapesOf(card.id, { phone }); if (typeof document === 'undefined') return { ...drawn, zone };
  const lights = new Lights(), things: THREE.Object3D[] = [lights.group, river(), ...await left(lights)], steam = steamMesh([{ at: city(9, 5.35, 2.78, HIGH + 0.4), high: 1.3, wide: 0.3, thick: 0.55 }], lights.lamps.slice(1, WALKERS), bakeNoise()); things.push(steam.mesh); let him: Game | null = null, theirs: Lamp[] = [], where: 'hand' | 'down' | 'out' = 'hand', shade = 1; const [his] = lights.lanterns; lights.lanterns[WALKERS + CARRY.indexOf(WATCHMAN)]!.bare = true;
  // Keep the watchman's carried and window slots at their original indices.
  lights.lamps.push(...sumpLamps());
  const carried = (game: Game): void => { const at = lampsOf(game.scene); CARRY.forEach((id, i) => { const l = lights.lanterns[WALKERS + i], p = at.get(`${card.id}/${id}`); if (!l) return; if (p) l.hold(p.x, p.y, p.z); else if (l.way !== 'out') l.out(); }); };
  /** the lookouts' lantern: at the leader's belt while he lives, and on the ground where he fell */
  const rounds = ({ fight }: Game): void => { const l = lights.lanterns[MOST - 1]!, f = fight.foes.find((x) => x.den === LOOKOUTS && x.rank === 'elite'); if (!f) { if (l.way !== 'out') l.out(); return; } const s = Math.sin(f.facing), c = Math.cos(f.facing); if (f.alive) l.hold(f.pos.x + c * HIP.aside + s * HIP.ahead, f.pos.y + HIP.up, f.pos.z - s * HIP.aside + c * HIP.ahead); else l.stands(f.pos.x, f.pos.y, f.pos.z, 0.6); };
  return {
    ...drawn, look: { ...drawn.look, damp: lines(/* (on paving only, and at most sixteen: not those in the well) */ lights.lamps.slice(1, WALKERS).filter((l) => l.at[1] < 28).slice(0, 16).map((l) => ({ ...l, power: l.power * (l.colour[2] > l.colour[0] ? 0.5 : 2.8), wide: 0.11 }))) }, things, zone, lamps: lights.lamps,
    draw(dt) { steam.time.value += dt; if (him) rounds(him); if (him && his) { const { pos, facing } = him.hero, s = Math.sin(facing), c = Math.cos(facing);
      // (picked up again it goes out for one picture, or the wide light would stay where it stood)
      if (where === 'out' || (where === 'hand' && his.told === 'ground')) his.out(); else if (where === 'down') his.stands(pos.x + c * HIP.aside + s * 0.35, pos.y, pos.z - s * HIP.aside + c * 0.35); else {
        const d = Math.min(...OTHERS.map((k) => { const { x, y, z } = lights.lanterns[k]!.at; return Math.hypot(x - pos.x, (y - pos.y) * 2, z - pos.z); })), to = Math.min(1, Math.max(SHADED.much, SHADED.much + ((1 - SHADED.much) * (d - SHADED.near)) / (SHADED.far - SHADED.near)));
        shade += (to - shade) * Math.min(1, dt * 2); his.hold(pos.x + c * HIP.aside + s * HIP.ahead, pos.y + HIP.up, pos.z - s * HIP.aside + c * HIP.ahead, shade);
      } carried(him); } lights.draw(dt); },
    carries(hands) { lights.carries(hands); },
    begin(game): Extra {
      him = game; const field = fieldOf(game.fight); theirs = THEIRS.map((n): Lamp => { const { x, y, z } = lights.lanterns[n]!.at; return { at: { x, y, z }, r: 6, lit: true }; }); let inside = false;
      return {
        // (the field is the whole fight's: it knows of these only while he is near them)
        tick() { const near = away(game.hero.pos, zone.camps[0]!.box) < 6; if (near !== inside) { inside = near; field.lamps = near ? theirs : []; } if (near) field.tend(); theirs.forEach((l, i) => { lights.lanterns[THEIRS[i]!]!.much = l.lit ? 1 : 0.12 * field.mended(l); }); },
        stop() { if (inside) field.lamps = []; him = null; where = 'hand'; his?.out(); lights.lanterns[BAY]!.much = 1; },
      };
    },
    // for what plays here: window 12 lit by hand, or burning as he left it; the windows across the river; his own lamp set down before him, out, or
    // back in his hand; and the one that stands in the eighth bay
    shows(name, how) {
      if (name === 'other bank') { lights.answers(); return true; } if (name === 'his lamp') { where = how === 'down' || how === 'out' ? how : 'hand'; return true; } if (name === 'bay lamp') { lights.lanterns[BAY]!.much = how === 'dark' ? 0 : 1; return true; }
      const n = /^window (\d+|all)$/.exec(name)?.[1]; if (!n) return false;
      for (let k = 1; k <= DOORS; k++) if (n === 'all' || Number(n) === k) lights.light(k, how !== 'dark', how === 'burning', how === 'glimmers' ? 0.32 : 1); return true;
    },
    end() { lights.dispose(); },
  };
}
