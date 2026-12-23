// The beds of a place whose machine has stopped (Ground.breaths): he presses the bag on the street's click, so many breaths (src/life/breaths.ts). His best
// share and his medals lie in the save beside the races'. Which bed and what it is called is the place's own data.
import '../../life/breaths.css';
import type { Playing } from '../../../pages/one/types';
import { STREET } from '../../kit/breath';
import { Breaths, SHARES, type BreathAt, type Medal, type Press } from '../../life/breaths';
import type { Row } from '../../menu/data';
import type { Mark } from '../../mmo/state';
import type { Offer, Part, Zone } from '../open';
import racesPart from '../parts/races';

const NAMES = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' } as const, ALL = ['bronze', 'silver', 'gold'] as const satisfies readonly Medal[], SAYS: Readonly<Record<Press, string>> = { good: 'Good', early: 'A little early', late: 'A little late', again: '' };
/** s that the last breath is let out before the result; m from the bed: further off he has left it; s that a word stays */
const REST = 1.4, AWAY = 2.6, WORD = 1.1;
/** the ring that closes on the click */
class Beat {
  private readonly el = document.createElement('div'); private readonly ring: HTMLElement; private readonly word: HTMLElement;
  constructor() { this.el.className = 'breath-beat'; this.el.innerHTML = '<i></i><i></i><b></b>'; this.ring = this.el.children[1] as HTMLElement; this.word = this.el.children[2] as HTMLElement; document.body.append(this.el); }
  show(near: number, word: string): void { this.ring.style.transform = `scale(${(1 - 0.5 * near).toFixed(3)})`; this.ring.style.opacity = String(Math.min(1, near * 5).toFixed(2)); if (this.word.textContent !== word) this.word.textContent = word; }
  stop(): void { this.el.remove(); }
}
function beds(o: Zone, r: BreathAt, shows: () => void): { readonly on: boolean; offer(): Offer | null; pin(): Mark; draw(): void; end(): void } {
  const { game, visit, mmo, haul } = o, ID = `breaths ${r.id}`, saved = visit.file.hero.get(racesPart); let beat: Beat | null = null, now: Breaths | null = null, blows = 0, had = false;
  const laden = (): boolean => game.hero.people.length > 0, medalOf = (share: number | undefined): Medal | null => (share === undefined ? null : [...ALL].reverse().find((m) => share >= SHARES[m]) ?? null);
  const deaf = o.fight.on((e) => { if (e.type === 'hit' || e.type === 'hurt') blows++; });
  const off = (why: string): 'lost' => { mmo.note({ type: 'say', text: why }); return 'lost'; };
  const begins = (): void => {
    const q = new Breaths(r.of, STREET.t); let rest = 0, said = 'Wait for the click', left = 3;
    const playing: Playing = {
      hands: 'all', stop() { now = null; beat?.stop(); beat = null; shows(); },
      tick(dt) {
        const p = game.hero.pos; if (blows) return off('You are in a fight. Somebody else takes the bag.'); if (Math.hypot(p.x - r.start.x, p.z - r.start.z) > AWAY) return off('You have left the bed. Somebody else takes the bag.'); if (q.over) return (rest += dt) > REST ? 'done' : 'on';
        if (q.tick(dt)) { said = 'That one was missing'; left = WORD * 1.6; game.sound('ui_deny'); } left -= dt; if (left <= 0) said = ''; if (q.over) { game.sound(q.lost ? 'ui_deny' : 'gong'); o.soon(); } return 'on';
      },
      get count() { return `${q.given + q.missed} of ${r.of}`; },
      use: () => (q.over ? null : { at: r.start, word: 'Press the bag', press: () => { const how = q.press(); if (!how || how === 'again') return; said = SAYS[how]; left = WORD; game.sound(how === 'good' ? 'heal' : 'rustle', r.start); } }),
      draw() { beat?.show(q.near, said); },
    };
    if (!o.plays(playing, (how) => { if (how === 'done') result(q); })) return; now = q; blows = 0; beat = new Beat(); game.put({ at: r.start, facing: r.facing }); shows();
  };
  const result = (q: Breaths): void => {
    const was = saved.best[r.id], { medal, share } = q, day = o.clock.day(), key = (m: string): string => `${r.id}.${m}`, fresh = medal ? ALL.slice(0, ALL.indexOf(medal) + 1).filter((m) => saved.paid[key(m)] === undefined) : []; let xp = 0, coins = 0;
    if (!q.lost && (was === undefined || share > was)) saved.best[r.id] = share; for (const m of fresh) { const p = visit.earner.errand('job'); xp += p.xp; coins += p.coins; saved.paid[key(m)] = day; }
    if (xp || coins) haul.gives({ xp, coins }, 'round'); o.soon();
    const rows: Row[] = q.lost ? [{ text: 'Three breaths were missing. The sister has taken the bag out of your hands.' }] : [{ text: `${q.good} of ${r.of} on the click. ${medal ? `${NAMES[medal]} medal.` : 'No medal this time.'}` }, { text: 'The machine runs again.', quiet: true }];
    if (coins) rows.push({ text: `You earn ${coins} coins.`, quiet: true });
    o.menu((shut) => ({ id: ID, title: r.name, back: shut, rows: () => [...rows, { act: 'Once more', main: true, do: () => { shut(); begins(); } }, { act: 'Leave', do: shut }] })); shows();
  };
  return {
    offer: () => (now || laden() ? null : { id: ID, at: r.start, reach: 1.8, word: r.word, waits: 6, press: begins }),
    get on(): boolean { return !!now; },
    pin: () => { const medal = medalOf(saved.best[r.id]); return { id: ID, kind: 'activity', at: r.start, name: medal ? `${r.name}: ${NAMES[medal]}` : r.name, done: medal === 'gold' }; },
    draw() { if (laden() !== had) { had = !had; shows(); } }, end() { deaf(); beat?.stop(); beat = null; },
  };
}
export default {
  id: 'breaths',
  begin(o) {
    const { breaths } = o.ground; if (!breaths?.length) return; const all: ReturnType<typeof beds>[] = [], shows = (): void => { /* (not while he plays it: the mark would hang over what he has to watch) */ o.marks(all.flatMap((x) => (x.on ? [] : [x.pin()]))); o.offers(all.flatMap((x) => x.offer() ?? [])); };
    all.push(...breaths.map((r) => beds(o, r, shows))); shows(); return { draw() { for (const x of all) x.draw(); }, end() { for (const x of all) x.end(); } };
  },
} satisfies Part;
