// Mission 15's places, each by itself and in its own metres, for the tests that play its beats without the city (m12-bare.ts). No test is in here.
import type { Game, Mark, Mission, PlaceParts } from '../../pages/one/types';
import type { Vec } from '../../src/core/hook';
import type { Solid } from '../../src/core/place';
import { Set4 } from '../../src/look/hall/build';
import { M15, type Place15 } from '../../src/one/m15/beats';
import { litter } from '../../src/one/m15/dining';
import { BARS, cast, drawLedge, drawPalace, PALACE } from '../../src/one/m15/palace';
import { drawPath, PATH, planks, sits } from '../../src/one/m15/path';
import { drawTables, folk } from '../../src/one/m15/square';
import { drawAnchor, saws, TOP, UNDER } from '../../src/one/m15/under';
import { MARKS, START } from '../../src/one/stories/city/supper';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), floor = (x: number, y: number, z: number, hx: number, hz: number): Solid => ({ x, y: y - 0.15, z, hx, hy: 0.15, hz }) as Solid;
/** what of a place is the city's own is one plain floor here */
const place = (id: Place15, draws: (s: Set4) => void, more: readonly Solid[], min: Vec, max: Vec, marks: Readonly<Record<string, Mark>> = MARKS[id]) => ({ build: (): PlaceParts => { const s = new Set4(); draws(s); return { ground: { solids: [...s.solids, ...more] }, marks: { start: Object.values(marks)[0]!, ...marks }, box: { min, max }, gone: id === 'under' ? UNDER.gone - 5 : -8 } as unknown as PlaceParts; } }), none = (): void => undefined;
const { kitchen, hx, front, ledge } = PALACE;
export const mission = {
  id: 'm15', beats: M15, starts: START, places: {
    square: place('square', drawTables, [floor(0, 0, 0, 15, 15)], V(-15, -0.5, -15), V(15, 2, 15)), path: place('path', drawPath, planks, V(-0.2, -0.6, -PATH.half - 1), V(PATH.wide + 0.2, 1.9, PATH.half + 1)),
    under: place('under', none, [floor((UNDER.from.x + UNDER.to.x) / 2, UNDER.to.y, (UNDER.from.z + UNDER.to.z) / 2, 2, 14)], V(-178, UNDER.to.y - 0.5, -120), V(-172, UNDER.to.y + 2, -92), { start: { at: UNDER.from, facing: 0 } }), anchor: place('anchor', drawAnchor, [floor(-6, TOP, -35, 6, 22)], V(-12, TOP - 0.5, -57), V(0, TOP + 2, -13)),
    palace: place('palace', drawPalace, BARS, V(-hx - 0.2, -0.6, kitchen.far - 1), V(hx + 0.2, 2.4, front)), ledge: place('ledge', drawLedge, [], V(ledge.x0 - 0.4, -0.6, ledge.end - 0.5), V(ledge.x1 + 0.2, 2.2, kitchen.far + 0.4)), rail: place('rail', none, [floor(0, 0, 0, 6, 4)], V(-6, -0.5, -4), V(6, 2, 4)),
  },
  async opened(game: Game) { if (game.id === 'square') folk(game); else if (game.id === 'path') sits(game); else if (game.id === 'anchor') { sits(game); saws(game); } else if (game.id === 'palace') { cast(game); litter(game); } },
} as unknown as Mission;
