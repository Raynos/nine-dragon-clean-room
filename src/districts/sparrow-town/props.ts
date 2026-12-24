// What the art catalogue gives Sparrow Town's street, each piece where somebody would have put it: metres along the street, up, and out to the drop; the
// turn off the view over the drop (0 looks out, 180 at the cliff).
import type * as THREE from 'three/webgpu';
import { GAMES, openGames } from '../../look/catalogue/games';
import { HAUL, openHaul } from '../../look/catalogue/haul';
import { HOME, openHome } from '../../look/catalogue/home';
import { HUM_STREET, openHumStreet } from '../../look/catalogue/hum-street';
import { NIGHT_MARKET, openNightMarket } from '../../look/catalogue/night-market';
import { RIVET, openRivet } from '../../look/catalogue/rivet';
import { WEST_MARKET, openWestMarket } from '../../look/catalogue/west-market';
import { WORKSHOP, openWorkshop } from '../../look/catalogue/workshop';
import type { Props } from '../../look/catalogue/catalogue';
import { Green } from '../../look/green/green';
import { CATCH, FORGE, GANTRY, LEDGE } from './dressing';
import { BACK, OUT, spot } from './where';

const SETS = [[RIVET, openRivet], [WORKSHOP, openWorkshop], [WEST_MARKET, openWestMarket], [NIGHT_MARKET, openNightMarket], [HUM_STREET, openHumStreet], [GAMES, openGames], [HOME, openHome], [HAUL, openHaul]] as const;
export type Put = readonly [name: string, x: number, z: number, turn: number, up?: number];
const B = BACK + .1;
export const PROPS: readonly Put[] = [
  // her plank: the forge with its bellows, tongs in the coals, rivets at hand. And his, with the cone where the rivet comes down
  ['rivet-forge', FORGE.x + .5, FORGE.z + .2, -90, FORGE.y], ['foot-bellows', FORGE.x + .5, FORGE.z - .5, -90, FORGE.y], ['tongs-bent', FORGE.x + .1, FORGE.z + .2, 0, FORGE.y + .84], ['rivet-keg', FORGE.x - 1.05, FORGE.z - .5, 20, FORGE.y], ['rivet-keg-shut', FORGE.x - 1.05, FORGE.z + .5, 0, FORGE.y],
  ['catcher-cone', CATCH.x - .58, CATCH.z, 0, CATCH.y + .72], ['rivet-keg-shut', CATCH.x + .9, CATCH.z - .4, 0, CATCH.y], ['sledge', CATCH.x + .5, CATCH.z + .5, 15, CATCH.y],
  ['hoist', 22, GANTRY.z, 0, GANTRY.high - .5], ['hoist', 51, GANTRY.z - .1, 0, 9.3], ['beam-sling', 22, GANTRY.z, 24, GANTRY.high - 2.02], ['dinner-tins', 18.6 + .5, LEDGE.z, 0, LEDGE.y], ['dinner-open', 20.4, LEDGE.z, 0, LEDGE.y],
  // hers on the gantry under the street (szeto.ts), open to the deck
  ['rivet-forge', 31.7, 9.3, -90, -6], ['foot-bellows', 31.7, 8.6, -90, -6],
  // what the trader sells, open to the street
  ['rivet-keg', 11.62, -2.3, 200], ['rivet-keg', 12.15, -2.32, 170], ['rivet-keg', 11.5, -1.78, 190], ['rivet-keg', 12.04, -1.8, 215], ['tongs-flat', 10.6, -3.4, 8, 1.1],
  // the spare forge, the kegs and plates, the hammocks
  ['rivet-forge', 19, -4, 20], ['foot-bellows', 18.35, -3.75, 20], ['rivet-keg', 17.35, -5.3, 0], ['rivet-keg-shut', 17.4, -4.8, 0], ['plate-stack', 22.4, -5.4, 0], ['rivet-keg-shut', 23.8, -5.5, 0], ['rivet-keg-shut', 23.8, -5.5, 40, .46], ['tap-hammer', 22.2, -3.4, 10, .3],
  ['beam-hammock', 27.1, -5.2, 0, .1], ['beam-hammock', 27.1, -5.15, 0, 1.2], ['beam-hammock', 27.1, -3.6, 0, .15], ['tool-bag', 36.9, 1.95, 200],
  // the strip crew's: their lamp, what they have cut loose, what they cut it with
  ['work-lamp', 50.6, -1.7, -90], ['plate-stack', 55.7, -1.5, 5], ['plate-stack', 55.6, -1.5, -4, .45], ['tool-bag', 54.1, -1.7, -60], ['sledge', 54.1, -1.1, 40],
  // and what they are about to take: a cart half loaded, the railing they have sawn off, and what they cut it with
  ['beam-cart', 52.3, -1.86, 0], ['railing-pile', 43.4, -1.84, 4], ['cutting-torch', 49.25, -1.98, 10],
  // the rope and bolt shop: a counter across it, tools on the wall
  ['tea-counter', 10.2, -3.4, 0], ['rope-coils', 9.7, -3.4, 12, 1.1], ['pegboard', 11.3, B + .02, 0, 1.75], ['wrench-rack', 8.8, B + .02, 0, 1.75], ['boots', 11.4, -3.1, 20], ['rope-coils', 8.95, -2.9, 90],
  // the soup: a stove with its pot behind the counter
  ['tea-counter', 14.4, -3.4, 0], ['noodle-stove', 13.4, -5.2, 0], ['stock-pot', 13.4, -5.2, 0, .56], ['rice-jar', 15.5, -5.3, 0], ['teacups', 14.9, -3.4, 0, 1.1], ['kettle', 13.8, -3.4, 30, 1.1],
  // before the spare forge: a vise on a bench
  ['workbench', 18.4, B + .4, 0], ['vise', 17.6, B + .5, 0, .96], ['parts-tray', 18.8, B + .4, 10, .96], ['apron', 20.1, B + .06, 0, 1], /* (on the pillars' faces) */ ['belt-peg', 12.4, -2.46, 0, 1.15], ['belt-peg', 24.75, -2.46, 0, 1.1], ['repair-stool', 19.6, -2.9, 0], ['cable-coil', 24.2, -3, 0],
  // the ones whose name they bear, in their cages, where the hammocks are
  ['bird-cage', 25.9, -2.95, 20, 2], ['bird-cage', 28.2, -2.95, -30, 2.05], ['hamper', 28.2, -3, 0], ['boots', 26, -3, -20],
  // down the street: a food cart before the pillar between the last two bays, and the plates that somebody cuts at the rail (sparks.ts), with his bottles
  ['tea-stall', 29.1, -1.85, 0], ['jute-sack', 28.05, -2.1, 25], ['repair-stool', 30.15, -1.55, 0], ['plate-stack', 38.3, 2.2, 0], ['tap-hammer', 38.75, 2.1, 40, .47],
  // along the homes
  ['market-bench', 4.1, -2.1, 0], ['loading-basket', 34.5, -1.9, 80], ['market-bench', 39.6, -2.1, 0], ['jute-sack', 41.8, -2, 10], ['rope-coils', 45.6, -2.05, 5], ['cable-drum', 57.2, -1.6, 0], ['hamper', 50.2, -2.1, 0], ['platform-scale', 24.9, -1.9, 0], ['jute-sack', 57.4, 1.5, 30], ['jute-sack', 57.3, 1, 80],
];
const SOFT = new Set(['foot-bellows', 'tongs-bent', 'tongs-flat', 'catcher-cone', 'sledge', 'tap-hammer', 'hoist', 'dinner-tins', 'dinner-open', 'beam-hammock', 'tool-bag', 'rope-coils', 'pegboard', 'wrench-rack', 'boots', 'teacups', 'kettle', 'vise', 'parts-tray', 'apron', 'cable-coil', 'bird-cage', 'stock-pot', 'hamper', 'jute-sack', 'repair-stool', 'beam-sling', 'belt-peg', 'belt-clipped']);
const sizeOf = (name: string): readonly number[] => { for (const [facts] of SETS) if (name in facts) return (facts as Readonly<Record<string, { size: readonly number[] }>>)[name]!.size; throw new Error(`no such prop: ${name}`); };
/** what of them is in his way. */
export const stopsOf = (puts: readonly Put[]): { at: [number, number, number]; half: [number, number, number]; turn: number }[] => puts.filter(([n]) => !SOFT.has(n)).map(([n, x, z, turn, up = 0]) => { const [w = 1, h = 1, d = 1] = sizeOf(n); return { at: [x, up, z], half: [w / 2, h / 2, d / 2], turn }; });
export const propStops = (): ReturnType<typeof stopsOf> => stopsOf(PROPS);
/** one mesh for each set. They throw no shadow. `on`: the street they stand on, in its own metres */
export async function props(puts: readonly Put[] = PROPS, on: typeof spot = spot): Promise<THREE.Mesh[]> {
  const out: THREE.Mesh[] = [];
  for (const [facts, open] of SETS) {
    const mine = puts.filter(([n]) => n in facts); if (!mine.length) continue; const set = await (open as () => Promise<unknown>)() as Props<string>, g = new Green();
    for (const [n, x, z, turn, up = 0] of mine) g.at(on(x, z, up + .015), OUT + turn, () => { set.put(g, n); }); const m = set.mesh(g); m.castShadow = false; m.receiveShadow = true; out.push(m); await new Promise((r) => { setTimeout(r, 16); });
  }
  return out;
}
