// The dining room of mission 15 by its own order of things: the table over, the grille, Yun and her stool, the telephone, the card; and fewer blades at once for whoever has
// lost to them three times. Whether a hand on the keys beats them, tools/walks/supper.mjs says.
import type * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Beat, Cue, Playing } from '../../pages/one/types';
import type { Foe } from '../../src/foes/foe';
import { M } from '../../src/metrics';
import { atOnce, DINING, litter } from '../../src/one/m15/dining';
import { BLADES, cast, PALACE } from '../../src/one/m15/palace';
import { OVER, RoundTable } from '../../src/one/m15/table';
import { type Bare, open } from './m12-bare';
import { mission } from './m15-places';

type Men = Playing & { men: Foe[] };
const begin = async (g: Bare, tries: number): Promise<Men> => (await (mission.starts['dining-room'] as Beat)({ game: g, place: g, fresh: !tries, tries } as unknown as Cue)) as Men;
/** so many seconds of it, in which nobody hurts him; `does` in every tick */
const plays = (g: Bare, p: Men, secs: number, does?: () => void): string => { let is = 'on'; for (let t = 0; t < secs && is === 'on'; t += M.tick) { g.hand.now += M.tick; g.hand.move.x = g.hand.move.y = 0; does?.(); g.fight.shield = true; g.fight.tick(g.hand as never, g.cam as never); for (const e of [...g.extras]) e.tick?.(M.tick); p.lens?.(M.tick); p.body?.(M.tick); is = p.tick(M.tick); } return is; };
const up = (p: Men): number => p.men.filter((f) => f.alive && !f.gone).length;

it('sends one blade fewer at a time from the fourth try on, and never fewer than two', () => { expect([0, 1, 2, 3, 4, 5, 9].map(atOnce)).toEqual([4, 4, 4, 3, 2, 2, 2]); });
it('goes in the order of the script, and the grille never closes over him', async () => {
  const g = await open(mission, 'palace', 15), over = new RoundTable(PALACE.table); over.group.userData.table = over; (g.scene as unknown as THREE.Scene).add(over.group); const p = await begin(g, 0), { phys } = g.fight, { yun, guards } = cast(g as never), { stool, phone, card } = litter(g as never), marks: string[] = []; g.cue = ((n: string) => { marks.push(n); }) as never;
  expect(p.hands).toBe('none'); expect(p.men).toHaveLength(0); plays(g, p, OVER.all + 0.1); expect(p.men).toHaveLength(4); expect(over.goes(9)).toBe(0); expect(p.hands).toBe('all'); expect(phys.isGone('m15-bars')).toBe(true);
  plays(g, p, DINING.out + 0.4); expect(yun.pos.x, 'she is out of the window').toBeGreaterThan(PALACE.hx); plays(g, p, DINING.back - DINING.out); expect(yun.pos.x, 'and back in').toBeLessThan(PALACE.hx); expect(stool.visible).toBe(true);
  // he goes to where the grille comes down: it is down before he is under it
  plays(g, p, 2, () => { g.hero.teleport({ x: PALACE.bars.x - 0.8, y: 0.02, z: -10 }, Math.PI / 2); }); expect(phys.isGone('m15-bars')).toBe(false); plays(g, p, 3); expect(guards.filter((s) => s.st.mode === 'down')).toHaveLength(2);
  const falls = (): void => { for (const f of p.men) if (!f.gone) g.fight.remove(f); }; falls(); plays(g, p, 0.1); expect(marks).toEqual(['yun-is-held']); plays(g, p, BLADES.bars - 0.2); expect(yun.st.tied).toBe(true); plays(g, p, 1); expect(phone.group.visible).toBe(true); expect(up(p)).toBe(0);
  plays(g, p, DINING.phone.all); expect(phone.group.visible).toBe(false); expect(up(p)).toBe(4); falls(); g.hero.teleport({ ...DINING.card, y: 0.02 }, 0); plays(g, p, 0.2); expect(p.men).toHaveLength(8); expect(card.visible).toBe(true); p.stop(); expect(phys.isGone('m15-bars')).toBe(true); expect(guards.every((s) => s.st.mode === 'move')).toBe(true);
});
it('leaves none of them behind the grille, where he could not reach him', async () => {
  const g = await open(mission, 'palace', 15), p = await begin(g, 3), { bars } = PALACE; plays(g, p, DINING.slams + 0.2); expect(g.fight.phys.isGone('m15-bars')).toBe(false); for (const [i, f] of p.men.entries()) f.dropIn({ x: bars.x + 1 + i * 2, y: 0.02, z: bars.z - 3 }, 0); plays(g, p, 0.5);
  expect(up(p)).toBeGreaterThan(0); for (const f of p.men) expect(f.pos.x < bars.x || f.pos.z > bars.z, `${f.pos.x} ${f.pos.z}`).toBe(true); p.stop();
}, 60000);
it('comes in more and smaller waves for whoever has lost to them often, and eight they are all the same', async () => {
  const g = await open(mission, 'palace', 15), p = await begin(g, 3), waves: number[] = []; expect(p.hands).toBe('all'); for (let k = 0; k < 6 && (k === 0 || p.men.length < 8); k++) { waves.push(up(p)); for (const f of p.men) if (!f.gone) g.fight.remove(f); plays(g, p, 0.1); plays(g, p, k ? 0.1 : BLADES.bars + DINING.phone.all + 0.1); } waves.push(up(p)); expect(waves).toEqual([3, 3, 2]); expect(p.men).toHaveLength(8); p.stop();
});
