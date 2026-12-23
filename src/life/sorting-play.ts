// He sorts the post (sorting.ts): the lens before the boxes, his keys the boxes' own until he leaves, the clock, and what he gets for it.
import type { Playing } from '../../pages/one/types';
import { shot } from '../one/standing';
import type { Row } from '../menu/data';
import type { Zone } from '../zone/open';
import type { AtBoxes } from '../zone/open/sorting';
import racesPart from '../zone/parts/races';
import { nextOf, type DashEnd } from './dash';
import { DashClock, secs } from './dash-clock';
import { medalOf } from './lamps';
import { Sorting, WRONG, type SortingAt } from './sorting';
import { SortingLook } from './sorting-look';
import { SortingWindow } from './sorting-window';

/** s that the last letter stays in the picture before the result; m from the boxes to the lens, on a wide picture and on an upright one */
const REST = 0.9, AWAY = [1.72, 2.05] as const, NAMES = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' } as const;
export function boxes(o: Zone, r: SortingAt, shows: () => void): AtBoxes {
  const { game, visit, mmo, haul, input } = o, ID = `sorting ${r.id}`, saved = visit.file.hero.get(racesPart), clock = new DashClock(), look = new SortingLook(r); let now: Sorting | null = null, blows = 0, had = false, stops = false; game.scene.add(look.group);
  const laden = (): boolean => game.hero.people.length > 0, off = (why: string): 'lost' => { mmo.note({ type: 'say', text: why }); return 'lost'; };
  const deaf = o.fight.on((e) => { if (e.type === 'hit' || e.type === 'hurt') blows++; });
  const win = new SortingWindow({
    puts(n) { const q = now, l = q?.letter; if (!q || !l) return; const how = q.put(n); if (how === 'wrong') { game.sound('ui_deny'); look.no(); win.no(n); } else if (how) { look.goes(l, n); look.heap(q.heap.slice(q.next, q.next + 3)); game.sound(q.over ? 'gong' : 'table_tap'); if (q.over) o.soon(); } },
    leaves() { stops = true; },
  });
  const key = (e: KeyboardEvent): void => { if (now && !e.repeat && !document.body.classList.contains('paused') && win.key(e.code)) e.preventDefault(); }; addEventListener('keydown', key);
  const eye = (tall: boolean) => { const d = AWAY[tall ? 1 : 0], [s, c] = [Math.sin(r.turn), Math.cos(r.turn)], low = tall ? 0.16 : 0.2; return shot({ x: r.wall.x + s * d, y: r.wall.y - low + 0.06, z: r.wall.z + c * d }, { x: r.wall.x, y: r.wall.y - low, z: r.wall.z }, tall ? 56 : 50, game.camera.aspect); };
  const begins = (): void => {
    const q = new Sorting(r, saved, visit.earner, o.clock, Math.random); let rest = 0; stops = false;
    const playing: Playing = {
      hands: 'none', use: () => null, lens: () => eye(game.camera.aspect < 1),
      tick(dt) { input.blocked = true; if (stops && !q.over) return 'lost'; if (q.left) return off('Too long without a letter.'); if (blows && !q.over) return off('You are in a fight. The post has to wait.'); if (q.over) return (rest += dt) > REST ? 'done' : 'on'; win.pad(); q.tick(dt); return 'on'; },
      draw(dt) { win.next(q.letter?.mark ?? null); clock.draw(q, null, 'Each letter into the box with the same drawing', q.wrong ? `${q.wrong} wrong` : '', 'Letter'); win.draw(dt, (n) => look.corners(n), game.camera); },
      stop() { now = null; clock.hide(); win.shuts(); look.heap([]); input.letGo(); input.blocked = false; input.consume('interact', 9); /* (not if the result follows: taken back now, the mouse would never reach its buttons. That window gives it back itself) */ if (input.device === 'desktop' && !q.over) input.lock(); shows(); },
    };
    if (!o.plays(playing, () => { if (q.over) result(q, q.over); })) return;
    now = q; blows = 0; game.put({ at: r.start, facing: r.facing }); look.deals(q.boxes); look.heap(q.heap.slice(0, 3)); clock.begins(q); win.opens(q.boxes); input.letGo(); input.blocked = true; input.frees(); shows();
  };
  const result = (q: Sorting, e: DashEnd): void => {
    if (e.xp || e.coins) haul.gives({ xp: e.xp, coins: e.coins }, 'round'); if (e.fresh.includes('gold')) haul.finds({ id: visit.gear.next++, base: r.prize, grade: 1, level: visit.earner.person.level }, game.hero.pos);
    const next = nextOf(r, e.time), rows: Row[] = [{ text: `${secs(e.time)} seconds. ${e.medal ? `${NAMES[e.medal]} medal.` : 'No medal this time.'}` }, { text: e.was === null ? 'Your first sack of post.' : e.best ? `A new best: ${secs(e.was - e.time)} s faster than before.` : `Your best is ${secs(e.was)} s.`, quiet: true }];
    if (q.wrong) rows.push({ text: `${q.wrong === 1 ? 'One letter' : `${q.wrong} letters`} in the wrong box: ${q.wrong * WRONG} s of your time.`, quiet: true }); if (next) rows.push({ text: `${NAMES[next.medal]} needs ${secs(next.time)} s.`, quiet: true }); if (e.coins) rows.push({ text: `You earn ${e.coins} coins.`, quiet: true });
    o.menu((shut) => ({ id: ID, title: r.name, back: shut, rows: () => [...rows, { act: 'Once more', main: true, do: () => { shut(); begins(); } }, { act: 'Leave', do: shut }] })); shows();
  };
  return {
    get on(): boolean { return !!now; }, offer: () => (now || laden() ? null : { id: ID, at: r.start, reach: 1.7, word: r.word, waits: 6, press: begins }),
    pin: () => { const best = saved.best[r.id], medal = medalOf(r, best); return { id: ID, kind: 'activity', at: r.start, name: medal ? `${r.name}: ${NAMES[medal]}, ${secs(best!)} s` : r.name, done: medal === 'gold' }; },
    draw(dt) { look.draw(dt); if (laden() !== had) { had = !had; shows(); } }, end() { deaf(); removeEventListener('keydown', key); clock.stop(); win.stop(); look.stop(); },
  };
}
