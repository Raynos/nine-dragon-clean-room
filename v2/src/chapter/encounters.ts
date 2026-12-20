import type { Vec } from '../core/hook';
import type { Game } from '../game/game';
import type { Den, DenFoe } from '../foes/dens';
import type { KindId } from '../foes/data';
import type { VariantId } from '../foes/variants';
import { legs, point, role, world } from '../ground/atlas';
import { HAWK_ARENA } from '../places/stack/hawk';
import { vec } from '../ground/city';

type Guard = KindId | Pick<DenFoe, 'kind' | 'variant' | 'perch' | 'rare'>;
interface Wave {
  name: string; level: number; guards: readonly Guard[]; boss?: boolean; variant?: VariantId;
  /** Half-size of the trigger on the walkable plane. */
  width?: number; depth?: number; radius?: number;
}
const WAVES: Record<string, Wave> = {
  'west-market:carp': { name: 'The food deck', level: 2, guards: ['cleaver_boy', 'toll_shooter', 'rope_dart', 'runner'], radius: 3.65, width: 6, depth: 18 },
  'west-market:han': { name: 'Iron Han', level: 3, guards: ['red_pole'], boss: true, width: 11.8, depth: 11.8 },
  'through-tower-station:yard-scales': { name: 'The weighing floor', level: 2, guards: ['cleaver_boy','cleaver_boy','toll_shooter'], width: 8, depth: 7, radius: 4.1 },
  'through-tower-station:yard-stair': { name: 'Haulage gang', level: 2, guards: ['rope_dart','cleaver_boy','cleaver_boy'], width: 6, depth: 5.7, radius: 3.2 },
  'through-tower-station:yard-roof': { name: 'Over the scales', level: 2, guards: ['toll_shooter','rope_dart','cleaver_boy'], width: 6, depth: 4.4, radius: 3.2 },
  'dragon-vein:hawk': { name: 'Neon Hawk', level: 6, guards: ['neon_hawk'], boss: true, width: 14, depth: 13 },
  'dragon-vein:valve-house': { name: 'The spotters', level: 5, guards: ['visor_blade','lookout','visor_gunner'], width: 6.6, depth: 5, radius: 3.46 },
  'taiping-ward:mask': { name: 'Red Mask', level: 5, guards: ['red_mask'], boss: true, width: 13.5, depth: 13.5 },
  'eighteen-steps:cart': { name: 'Seizure detail', level: 3, guards: ['visor_blade','visor_gunner'], width: 5, depth: 6, radius: 2.7 },
  'eighteen-steps:shield-wall': { name: 'The shield wall', level: 4, guards: ['visor_blade','visor_gunner','visor_blade','visor_blade'], width: 8, depth: 6.8, radius: 3.9 },
  'eighteen-steps:upper-gunner': { name: 'Overwatch', level: 3, guards: ['visor_gunner'], width: 12, depth: 3 },
  'eighteen-steps:lower-gunner': { name: 'The weigher', level: 3, guards: ['visor_gunner'], width: 4, depth: 6 },
  'dragon-gate-square:tables': { name: 'The front tables', level: 1, guards: ['cleaver_boy', 'cleaver_boy'], radius: 5 },
  'dragon-gate-square:back-door': { name: 'Kitchen door', level: 1, guards: ['cleaver_boy', 'toll_shooter', 'cleaver_boy'], radius: 4.7, width: 14 },
  'dragon-gate-square:escape': { name: 'The old pigeon run', level: 1, guards: ['cleaver_boy', 'toll_shooter', 'cleaver_boy'], radius: 3.2 },
};
function post(at: Vec, w: number, d = w) {
  return { min: { x: at.x - w, y: at.y - 1.9, z: at.z - d }, max: { x: at.x + w, y: at.y + 2.5, z: at.z + d } };
}
/** Use the same packed ground grid as the player. A moved stall cannot strand
 * the last enemy on top of a bin or put two reinforcements on the same step. */
export function placeWave(g: Game, id: string, at: Vec, plan: Wave): Den {
  const { name, level, boss, variant, guards, radius = 3.4, width = 8, depth = 7 } = plan;
  const foes: DenFoe[] = [];
  const free = (i: number, size: number): Vec => {
    for (let t = 0; t < 45; t++) {
      const a = (i / guards.length + .085 + t * .083) * Math.PI * 2;
      const r = size * (t < 12 ? 1 : t < 24 ? .73 : .45);
      const p = g.nav.nearest({ x: at.x + r * Math.sin(a), y: at.y, z: at.z + r * Math.cos(a) }, 1.4);
      if (!p || Math.abs(p.y - at.y) > .8 || !g.nav.lineClear(at, p)) continue;
      if (foes.every((f) => Math.hypot(f.at.x - p.x, f.at.z - p.z) > 1.35)) return p;
    }
    return at;
  };
  guards.forEach((guard, i) => {
    const p = free(i, guards.length === 1 ? 0 : radius);
    foes.push({ at: p, facing: Math.atan2(at.x - p.x, at.z - p.z), variant: !i ? variant : undefined,
      boss: !i && boss, ...(typeof guard === 'string' ? { kind: guard } : guard) });
  });
  return { id, name, level, box: post(at, width, depth), foes, callAt: free(0, Math.min(width, depth) - .7) };
}
export function storyWave(g: Game, id: string): void {
  const plan = WAVES[id];
  if (!plan || g.fight.dens.has(id)) return;
  const at = id === 'dragon-vein:hawk' ? HAWK_ARENA.posts[g.log.flag('hawk-pipe') ? 2 : g.log.flag('hawk-duel') ? 1 : 0] : g.at(id);
  const h = g.hero.pos;
  const coming = Math.hypot(h.x - at.x, h.y - at.y, h.z - at.z) < 16 && Math.abs(h.y - at.y) < 3;
  g.fight.dens.add({ ...placeWave(g, id, at, plan), once: true, coming });
}

export const COLLECTOR = 'mei-shutter';
export const BREAKER = 'breaker-guard';
export const THREAD = 'red-thread';
export function squareCamps(g: Game): void {
  if (!g.log.flag('mei-safe')) {
    const at = vec(world([-87.8, 0, -30.9]));
    g.fight.dens.add({ id: COLLECTOR, name: 'At Mei’s shutter', level: 1, passive: true, once: true,
      box: post(at, 2), foes: [{ kind: 'cleaver_boy', variant: 'collector', at, facing: -1.82 }] });
  }
  const dens: [string, string, KindId[]][] = [
    ['square-den-1', 'Below the shrine', ['cleaver_boy', 'cleaver_boy', 'toll_shooter']],
    ['square-den-2', 'Impounded goods', ['cleaver_boy', 'toll_shooter', 'cleaver_boy']],
    ['square-den-3', 'Pigeon loft', ['rope_dart', 'cleaver_boy', 'cleaver_boy']],
  ];
  for (const [i, [key, name, guards]] of dens.entries()) {
    const p = point(key), at = g.at(role(p)), [x0, x1, z0, z1] = legs(p.floor)[0].floor;
    const den = i === 1
      ? placeWave(g, key, { ...at, x: at.x + 2.8 }, { name, level: 1, guards, radius: 2.7, width: 3.1, depth: 3.6 })
      : placeWave(g, key, at, { name, level: 1 + Number(i === 2), guards, width: Math.min(5.6, (x1 - x0) / 3), depth: Math.min(4, (z1 - z0) / 3) });
    // Leave the loading side of the Goods Yard and the radio roof's edge clear.
    if (i === 2) den.box = post(at, 3.35, 3.25);
    g.fight.dens.add({ ...den, respawn: 65 + i * 10 });
  }
  const special = (id: string, key: string, name: string, kind: KindId, variant: VariantId, passive: boolean) => {
    const at = g.at(role(point(key)));
    const den = placeWave(g, id, at, { name, level: 2, guards: [kind], variant, width: 5 });
    g.fight.dens.add({ ...den, passive, respawn: 90 });
  };
  special('square-elite', 'square-elite', 'Toll Collector', 'red_pole', 'toll_collector', false);
  special(THREAD, 'square-rare-1', 'Red Thread', 'rope_dart', 'red_thread', true);
}
