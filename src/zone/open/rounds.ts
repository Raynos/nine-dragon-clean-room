// The rounds of a place (Ground.rounds): a row of rivets to be tapped, and the bad one found by its sound (src/life/rivets.ts). Best time and medals lie in
// the save beside the races'. A blow ends it. Which beam and what it is called is the place's own data.
import type { Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { HOLDS, MEDALS, Rivets, headAt, WRONG, medalOf, type Heard, type RoundAt } from '../../life/rivets';
import { RivetsLook } from '../../life/rivets-look';
import type { Row } from '../../menu/data';
import type { Mark } from '../../mmo/state';
import type { Offer, Part, Zone } from '../open';
import racesPart from '../parts/races';

const NAMES = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' } as const;
/** m from the row: further off he has left it; s that the last one stays in the picture */
const AWAY = 9, REST = 1.2;
const secs = (t: number): string => t.toFixed(1);
type Tap = { i: number; sound: Heard };
/** Only a tap tells him how it sounds. Before it he sees which piece is under his hand. */
export function metalPrompt(q: Rivets, p: Vec, tap: Tap | null, yaw = 0): Playing['prompt'] {
  if (q.over) return null;
  const i = q.before(p), r = q.at, noun = r.bells ? 'bell' : 'rivet';
  if (i === null) {
    let closest = 0, distance = Infinity;
    for (let n = 0; n < r.heads; n++) {
      const h = headAt(r, n), d = Math.hypot(h.x - p.x, h.z - p.z);
      if (d < distance) { closest = n; distance = d; }
    }
    const h = headAt(r, closest), turn = Math.round((Math.atan2(h.x-p.x,p.z-h.z)+yaw)*4/Math.PI);
    const arrow = distance < .25 ? '' : '↑↗→↘↓↙←↖'[(turn%8+8)%8] + ' ';
    return { press: 'walk', text: `${arrow}Step up to ${noun} ${closest + 1}.` };
  }
  const piece = `${noun} ${i + 1}/${r.heads}`;
  if (tap?.i !== i) return { press: 'interact', text: `Tap ${piece} · Hold if dull` };
  if (tap.sound === 'rings') return { press: 'interact', text: `${r.bells ? 'Bell' : 'Rivet'} ${i + 1} rings. ${q.far ? 'Release.' : 'Move along.'}` };
  return { press: 'interact', text: `Mark dull ${piece}`, hold: HOLDS, far: q.far };
}
function runs(o: Zone, r: RoundAt, shows: () => void): { readonly on: boolean; offer(): Offer | null; pin(): Mark; draw(dt: number): void; end(): void } {
  const { game, visit, mmo, haul } = o, ID = `round ${r.id}`, saved = visit.file.hero.get(racesPart), look = new RivetsLook(r); game.scene.add(look.group); let now: Rivets | null = null, blows = 0, had = false;
  /** he carries somebody: his hands are full */ const laden = (): boolean => !!game.hero.people?.length;
  const deaf = o.fight.on((e) => { if (e.type === 'hit' || e.type === 'hurt') blows++; });
  const off = (why: string): 'lost' => { mmo.note({ type: 'say', text: why }); return 'lost'; };
  const begins = (): void => {
    const q = new Rivets(r, Math.random); let rest = 0, tap: Tap | null = null;
    const button = (i: number, does: 'tap' | 'mark'): void => {
      const at = headAt(r, i);
      if (does === 'tap') {
        const sound = q.tap(i); tap = { i, sound };
        game.sound(sound === 'rings' ? 'hit_metal' : 'table_tap', at);
        if (sound === 'dull') look.shakes(i);
        return;
      }
      tap = null;
      if (q.mark(i)) { game.sound('quest_step', at); look.changed(i); if (q.over) { game.sound('gong'); o.soon(); } } else { game.sound('ui_deny'); mmo.note({ type: 'say', text: r.bells ? 'That one was whole. Five seconds.' : 'That one was sound. Five seconds.' }); }
    };
    const playing: Playing = {
      hands: 'all', stop() { now = null; look.reset(); shows(); },
      tick(dt) {
        if (q.over) return (rest += dt) > REST ? 'done' : 'on'; if (blows) return off('You are in a fight. The round is off.');
        q.tick(dt); const p = game.hero.pos, near = q.before(p), does = q.hand(dt, game.hand.isHeld('interact'), near);
        if (tap && tap.i !== near) tap = null;
        if (does) button(near!, does);
        if (near === null && Math.min(...[0, r.heads - 1, r.heads >> 1].map((i) => { const h = headAt(r, i); return Math.hypot(h.x - p.x, h.z - p.z); })) > AWAY) return off(`You have left the ${r.bells ? 'row' : 'beam'}. The round is off.`); return 'on';
      },
      get count() { return `Found ${q.found} of ${r.finds}, ${Math.floor(q.t)} s`; },
      get prompt() { return metalPrompt(q, game.hero.pos, tap, game.cam.yaw); },
      draw() { look.before(q.over ? null : q.before(game.hero.pos)); },
    };
    if (!o.plays(playing, (how) => { if (how === 'done') result(q); })) return; now = q; blows = 0; game.put({ at: r.start, facing: r.facing }); shows();
  };
  const result = (q: Rivets): void => {
    const was = saved.best[r.id], medal = medalOf(r, q.t), day = o.clock.day(), key = (m: string): string => `${r.id}.${m}`, fresh = medal ? MEDALS.slice(0, MEDALS.indexOf(medal) + 1).filter((m) => saved.paid[key(m)] === undefined) : []; let xp = 0, coins = 0;
    if (was === undefined || q.t < was) saved.best[r.id] = q.t; for (const m of fresh) { const p = visit.earner.errand('job'); xp += p.xp; coins += p.coins; saved.paid[key(m)] = day; }
    if (xp || coins) haul.gives({ xp, coins }, 'round'); o.soon();
    const rows: Row[] = [{ text: `${secs(q.t)} seconds. ${medal ? `${NAMES[medal]} medal.` : 'No medal this time.'}` }, { text: was === undefined ? 'Your first round here.' : q.t < was ? `A new best: ${secs(was - q.t)} s faster than before.` : `Your best is ${secs(was)} s.`, quiet: true }];
    if (q.wrong) rows.push({ text: `${q.wrong === 1 ? `One ${r.bells ? 'whole bell' : 'sound rivet'}` : `${q.wrong} ${r.bells ? 'whole bells' : 'sound rivets'}`} marked: ${q.wrong * WRONG} s of your time.`, quiet: true }); if (coins) rows.push({ text: `You earn ${coins} coins.`, quiet: true });
    o.menu((shut) => ({ id: ID, title: r.name, back: shut, rows: () => [...rows, { act: 'Once more', main: true, do: () => { shut(); begins(); } }, { act: 'Leave', do: shut }] })); shows();
  };
  return {
    offer: () => (now || laden() ? null : { id: ID, at: r.start, reach: 2, word: r.word, waits: 6, press: begins }),
    get on(): boolean { return !!now; },
    pin: () => { const best = saved.best[r.id], medal = medalOf(r, best); return { id: ID, kind: 'activity', at: r.start, name: medal ? `${r.name}: ${NAMES[medal]}, ${secs(best!)} s` : r.name, done: medal === 'gold' }; },
    draw(dt) { look.draw(dt); if (laden() !== had) { had = !had; shows(); } }, end: () => { deaf(); look.stop(); },
  };
}
export default {
  id: 'rounds',
  begin(o) {
    const { rounds } = o.ground; if (!rounds?.length) return; const all: ReturnType<typeof runs>[] = [], shows = (): void => { /* (not while he plays it: the mark would hang over what he has to watch) */ o.marks(all.flatMap((x) => (x.on ? [] : [x.pin()]))); o.offers(all.flatMap((x) => x.offer() ?? [])); };
    all.push(...rounds.map((r) => runs(o, r, shows))); shows(); return { draw(dt) { for (const x of all) x.draw(dt); }, end() { for (const x of all) x.end(); } };
  },
} satisfies Part;
