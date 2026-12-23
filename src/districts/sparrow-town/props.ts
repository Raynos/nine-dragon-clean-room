// What the art catalogue gives Sparrow Town's street, each piece where somebody would have put it: metres along the street, up, and out to the drop; the
// turn off the view over the drop (0 looks out, 180 at the cliff).
import type * as THREE from 'three/webgpu';
import { GAMES, openGames } from '../../look/catalogue/games';
import { HOME, openHome } from '../../look/catalogue/home';
import { HUM_STREET, openHumStreet } from '../../look/catalogue/hum-street';
import { NIGHT_MARKET, openNightMarket } from '../../look/catalogue/night-market';
import { WEST_MARKET, openWestMarket } from '../../look/catalogue/west-market';
import { WORKSHOP, openWorkshop } from '../../look/catalogue/workshop';
import type { Props } from '../../look/catalogue/catalogue';
import { Green } from '../../look/green/green';
import { BACK, OUT, spot } from './where';

const SETS = [[WORKSHOP, openWorkshop], [WEST_MARKET, openWestMarket], [NIGHT_MARKET, openNightMarket], [HUM_STREET, openHumStreet], [GAMES, openGames], [HOME, openHome]] as const;
type Put = readonly [name: string, x: number, z: number, turn: number, up?: number];
const B = BACK + .1;
export const PROPS: readonly Put[] = [
  // the rope and bolt shop: a counter across it, tools on the wall
  ['tea-counter', 10.2, -3.4, 0], ['rope-coils', 9.7, -3.4, 12, 1.1], ['pegboard', 11.3, B + .02, 0, 1.75], ['wrench-rack', 8.8, B + .02, 0, 1.75], ['boots', 11.4, -3.1, 20], ['rope-coils', 8.95, -2.9, 90],
  // the soup: a stove with its pot behind the counter
  ['tea-counter', 14.4, -3.4, 0], ['noodle-stove', 13.4, -5.2, 0], ['stock-pot', 13.4, -5.2, 0, .56], ['rice-jar', 15.5, -5.3, 0], ['teacups', 14.9, -3.4, 0, 1.1], ['kettle', 13.8, -3.4, 30, 1.1],
  // before the spare forge: a vise on a bench
  ['workbench', 18.4, B + .4, 0], ['vise', 17.6, B + .5, 0, .96], ['parts-tray', 18.8, B + .4, 10, .96], ['apron', 20.1, B + .06, 0, 1], ['repair-stool', 19.6, -2.9, 0], ['cable-coil', 24.2, -3, 0],
  // the ones whose name they bear, in their cages, where the hammocks are
  ['bird-cage', 25.9, -2.95, 20, 2], ['bird-cage', 28.2, -2.95, -30, 2.05], ['hamper', 28.2, -3, 0], ['boots', 26, -3, -20],
  // along the homes
  ['market-bench', 4.1, -2.1, 0], ['loading-basket', 34.5, -1.9, 80], ['market-bench', 39.6, -2.1, 0], ['jute-sack', 41.8, -2, 10], ['cable-drum', 57.2, -1.6, 0], ['hamper', 50.2, -2.1, 0], ['platform-scale', 24.9, -1.9, 0], ['jute-sack', 57.4, 1.5, 30], ['jute-sack', 57.3, 1, 80],
];
const SOFT = new Set(['rope-coils', 'pegboard', 'wrench-rack', 'boots', 'teacups', 'kettle', 'vise', 'parts-tray', 'apron', 'cable-coil', 'bird-cage', 'stock-pot', 'hamper', 'jute-sack', 'repair-stool']);
const sizeOf = (name: string): readonly number[] => { for (const [facts] of SETS) if (name in facts) return (facts as Readonly<Record<string, { size: readonly number[] }>>)[name]!.size; throw new Error(`no such prop: ${name}`); };
export const propStops = (): { at: [number, number, number]; half: [number, number, number]; turn: number }[] => PROPS.filter(([n]) => !SOFT.has(n)).map(([n, x, z, turn, up = 0]) => { const [w = 1, h = 1, d = 1] = sizeOf(n); return { at: [x, up, z], half: [w / 2, h / 2, d / 2], turn }; });
/** one mesh for each set. They throw no shadow */
export async function props(): Promise<THREE.Mesh[]> {
  const out: THREE.Mesh[] = [];
  for (const [facts, open] of SETS) {
    const mine = PROPS.filter(([n]) => n in facts); if (!mine.length) continue; const set = await (open as () => Promise<unknown>)() as Props<string>, g = new Green();
    for (const [n, x, z, turn, up = 0] of mine) g.at(spot(x, z, up + .015), OUT + turn, () => { set.put(g, n); }); const m = set.mesh(g); m.castShadow = false; m.receiveShadow = true; out.push(m); await new Promise((r) => { setTimeout(r, 16); });
  }
  return out;
}
