// A round of balsa or oak (sort.ts), as he plays it: the button at the joiner's chest, the clock, the medals. Best time and medals lie in the save beside the
// races'. A blow from somebody ends it. src/zone/open/props.ts fetches this when he is on the bridge.
import type { Playing } from '../../../pages/one/types';
import { MEDALS, medalOf } from '../../life/rivets';
import type { Row } from '../../menu/data';
import type { Running, Zone } from '../../zone/open';
import racesPart from '../../zone/parts/races';
import { ROW } from './furniture';
import { TIMES, Sort, WRONG, deal, row } from './sort';
import { DECK, EAST, MID } from './where';

const ID = 'goodnight-bridge.balsa', NAME = 'Balsa or oak', NAMES = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' } as const;
/** where he begins: before the row, with the wind from his right */
export const START = { x: -47.5, y: DECK + .05, z: MID + 5.4 };
/** m from the middle of the row: further off he has left it; s that the last one stays in the picture */
const AWAY = 15, REST = 1.2, secs = (t: number): string => t.toFixed(1);
export function sorting(o: Zone): Running {
  const { game, visit, mmo, haul } = o, saved = visit.file.hero.get(racesPart), facing = EAST * Math.PI / 180, mid = { x: ROW.reduce((n, f) => n + f.x, 0) / ROW.length, z: MID + ROW.reduce((n, f) => n + f.q, 0) / ROW.length };
  let on = false, blows = 0, over = false; const deaf = o.fight.on((e) => { if (!over && e.type === 'hurt') blows++; });
  const shows = (): void => {
    const best = saved.best[ID], medal = medalOf({ medals: TIMES }, best); o.marks([{ id: ID, kind: 'activity', at: START, name: medal ? `${NAME}: ${NAMES[medal]}, ${secs(best!)} s` : NAME, done: medal === 'gold' }]);
    o.offers(on || game.hero.people?.length ? [] : [{ id: ID, at: START, reach: 2, word: 'Sort the balsa from the oak', press: begins }]);
  };
  const off = (why: string): 'lost' => { mmo.note({ type: 'say', text: why }); return 'lost'; };
  const begins = (): void => {
    const q = new Sort(deal(ROW.map((f) => f.id), Math.random)); let rest = 0;
    const playing: Playing = {
      hands: 'all', stop() { on = false; row.struck = null; shows(); },
      tick(dt) { if (q.over) return (rest += dt) > REST ? 'done' : 'on'; if (blows) return off('You are in a fight. The round is off.'); q.tick(dt); const p = game.hero.pos; return Math.hypot(p.x - mid.x, p.z - mid.z) > AWAY ? off('You have left the furniture. The round is off.') : 'on'; },
      get count() { return `${q.found} of ${q.of}   ${secs(q.t)} s`; },
    };
    if (!o.plays(playing, (how) => { if (how === 'done') result(q); })) return;
    on = true; blows = 0; row.mend?.(); row.wood = new Map(q.wood); game.put({ at: START, facing }); mmo.note({ type: 'say', text: 'Strike the balsa. It rocks when the wind comes.' }); shows();
    row.struck = (id) => { const is = q.strikes(id); if (is === 'breaks') { if (q.over) { game.sound('gong'); o.soon(); } } else if (is) { game.sound('ui_deny'); mmo.note({ type: 'say', text: 'That one was oak. Eight seconds.' }); } };
  };
  const result = (q: Sort): void => {
    const was = saved.best[ID], medal = medalOf({ medals: TIMES }, q.t), day = o.clock.day(), key = (m: string): string => `${ID}.${m}`; let xp = 0, coins = 0;
    if (was === undefined || q.t < was) saved.best[ID] = q.t; for (const m of medal ? MEDALS.slice(0, MEDALS.indexOf(medal) + 1) : []) if (saved.paid[key(m)] === undefined) { const p = visit.earner.errand('job'); xp += p.xp; coins += p.coins; saved.paid[key(m)] = day; }
    if (xp || coins) haul.gives({ xp, coins }, 'round'); o.soon();
    const rows: Row[] = [{ text: `${secs(q.t)} seconds. ${medal ? `${NAMES[medal]} medal.` : 'No medal this time.'}` }, { text: was === undefined ? 'Your first round here.' : q.t < was ? `A new best: ${secs(was - q.t)} s faster than before.` : `Your best is ${secs(was)} s.`, quiet: true }];
    if (q.wrong) rows.push({ text: `${q.wrong === 1 ? 'One blow' : `${q.wrong} blows`} on oak: ${q.wrong * WRONG} s of your time.`, quiet: true }); if (coins) rows.push({ text: `You earn ${coins} coins.`, quiet: true });
    o.menu((shut) => ({ id: ID, title: NAME, back: shut, rows: () => [...rows, { act: 'Once more', main: true, do: () => { shut(); begins(); } }, { act: 'Leave', do: shut }] })); shows();
  };
  shows(); return { end() { over = true; deaf(); row.struck = null; } };
}
