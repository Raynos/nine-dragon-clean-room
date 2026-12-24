// The kite fights of a place (Ground.kiteFights): he takes a line at the cliff and flies against three, one after the other. He steers over the other's line and holds the button to pull; a line cuts
// only while it runs over another (src/life/kite-fight.ts). The most he ever cut and his medals lie in the save beside the races'. Where it is and what it is called is the place's own data.
import '../../life/kite-fight.css';
import type { Lens, Playing } from '../../../pages/one/types';
import { FLYERS, KITES, KiteFight, MEDALS, medalOf, type KiteFightAt } from '../../life/kite-fight';
import { KiteFightLook } from '../../life/kite-fight-look';
import type { Row } from '../../menu/data';
import type { Mark } from '../../mmo/state';
import type { Offer, Part, Zone } from '../open';
import racesPart from '../parts/races';

const NAMES = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' } as const;
/** s that the lens needs to its place, and that the first word stands; px that a finger slides for the whole way */
const GOES = .7, SAYS = 5, SLIDES = 70;
const kites = (n: number): string => (n === 1 ? '1 kite' : `${n} kites`), part = (k: number): string => `${Math.ceil(k * 100)}%`;
/** on glass: a finger that slides to a side, anywhere but on a button */
function slide(on: Window | null): { side(): number; stop(): void } {
  let id = -1, from = 0, x = 0; if (!on) return { side: () => 0, stop() {} };
  const down = (e: Event): void => { const q = e as PointerEvent; if (id < 0 && q.pointerType === 'touch' && !(q.target as Element | null)?.closest?.('button')) { id = q.pointerId; from = x = q.clientX; } };
  const move = (e: Event): void => { const q = e as PointerEvent; if (q.pointerId === id) x = q.clientX; }, up = (e: Event): void => { if ((e as PointerEvent).pointerId === id) { id = -1; from = x = 0; } };
  const all = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]] as const; for (const [n, f] of all) on.addEventListener(n, f);
  return { side: () => Math.max(-1, Math.min(1, (x - from) / SLIDES)), stop() { for (const [n, f] of all) on.removeEventListener(n, f); } };
}
/** What stands over the picture while he flies: which kite, both strings and the wind (the page's own counter goes while a deed has a lens), and on glass the button that lets him out, for the stick is hidden */
function above(leaves: () => void): { says(count: string): void; stop(): void } {
  if (typeof document === 'undefined') return { says() {}, stop() {} }; const count = Object.assign(document.createElement('p'), { className: 'kite-count' }), leave = Object.assign(document.createElement('button'), { type: 'button' as const, className: 'kite-leave', textContent: 'Leave' });
  leave.onclick = leaves; document.body.append(count, leave); return { says(t) { if (count.textContent !== t) count.textContent = t; }, stop() { count.remove(); leave.remove(); } };
}
function flown(o: Zone, r: KiteFightAt, shows: () => void): { readonly on: boolean; offer(): Offer | null; pin(): Mark; draw(dt: number): void; end(): void } {
  const { game, visit, mmo, haul } = o, ID = `kites ${r.id}`, saved = visit.file.hero.get(racesPart), look = new KiteFightLook(r); game.scene.add(look.group); let now: KiteFight | null = null, blows = 0, had = false;
  /** he carries somebody: his hands are full */ const laden = (): boolean => game.hero.people.length > 0;
  const deaf = o.fight.on((e) => { if (e.type === 'hit' || e.type === 'hurt') blows++; }), off = (why: string): 'lost' => { mmo.note({ type: 'say', text: why }); return 'lost'; };
  const { middle: m, out, side } = look;
  /** behind the two, low, so that their hands are at the bottom of the picture and the longest line still is in it */
  const eye = (): Lens => { const tall = game.camera.aspect < 1, back = tall ? 9 : 5.2, e = { x: m.x - out.x * back - side.x * .4, y: m.y + .55, z: m.z - out.z * back - side.z * .4 }; return { eye: e, look: { yaw: Math.atan2(-out.x, -out.z), pitch: tall ? .5 : .47 }, fov: tall ? 80 : 68 }; };
  const begins = (): void => {
    const q = new KiteFight(Math.random), finger = slide(typeof window === 'undefined' ? null : window); let zoom = 0, moved = false, t = 0, free = false, leaves = false, saws = 0; const top = above(() => { leaves = true; });
    const playing: Playing = {
      hands: 'none', stop() { now = null; finger.stop(); top.stop(); shows(); }, skip() { leaves = true; },
      tick(dt) {
        if (leaves) return 'lost'; if (blows) return off('You are in a fight. The line is cut.'); if (q.over) return 'done'; t += dt; const x = o.input.move.x || finger.side(); if (Math.abs(x) > .2) moved = true;
        /* (the press that gave him the line is not the one that pulls) */ const held = game.hand.isHeld('interact'); if (!held) free = true; const told = q.tick(dt, x, held && free); top.says(playing.count ?? '');
        if (told === 'touch') game.sound('table_tap', r.start); else if (told === 'cut') { game.sound('gong', r.rival); mmo.note({ type: 'say', text: q.cut === FLYERS.length ? 'Cut. That was the last of them.' : 'Cut! The next one lets his kite up.' }); o.soon(); } else if (told === 'lost') { game.sound('ui_deny'); mmo.note({ type: 'say', text: 'Your line is through. There it goes.' }); }
        if (q.crossed && (saws += dt) > .35) { saws = 0; game.sound('rustle', r.start); } return 'on';
      },
      get count() { return `Kite ${Math.min(q.cut + 1, FLYERS.length)} of ${FLYERS.length}. Your string ${part(q.his.string)}, theirs ${part(q.rival.string)}, wind ${Math.ceil(q.left)} s`; },
      get prompt() {
        if (q.over || q.falls) return null; const short = q.his.line < KITES.least + 1.5; if (!moved && t < SAYS) return { press: 'walk' as const, text: o.input.device === 'touch' ? 'Slide a finger to steer the kite' : 'Steer the kite over the other line' };
        return { press: 'interact' as const, text: q.crossed ? (short ? 'Too short: let go, and get out from under it' : 'Crossed: hold to pull and cut') : short ? 'Let the line run out' : 'Steer across the other line, then pull' };
      },
      lens(dt) { zoom += dt / GOES; return zoom < .3 ? null : eye(); },
    };
    if (!o.plays(playing, (how) => { if (how === 'done') result(q); })) { finger.stop(); top.stop(); return; } now = q; blows = 0; look.opens().catch((e: unknown) => console.warn('the kites did not come:', e)); game.put({ at: r.start, facing: r.facing }); shows();
  };
  const result = (q: KiteFight): void => {
    const was = saved.best[r.id], medal = medalOf(r.medals, q.cut), day = o.clock.day(), key = (x: string): string => `${r.id}.${x}`, fresh = medal ? MEDALS.slice(0, MEDALS.indexOf(medal) + 1).filter((x) => saved.paid[key(x)] === undefined) : []; let xp = 0, coins = 0;
    if (q.cut && (was === undefined || q.cut > was)) saved.best[r.id] = q.cut; for (const x of fresh) { const p = visit.earner.errand('job'); xp += p.xp; coins += p.coins; saved.paid[key(x)] = day; }
    if (xp || coins) haul.gives({ xp, coins }, 'round'); o.soon();
    const rows: Row[] = [{ text: `${q.cut ? kites(q.cut) : 'No kite'} cut. ${medal ? `${NAMES[medal]} medal.` : 'No medal this time.'}` }, { text: was !== undefined && was >= q.cut ? `Your best is ${kites(was)}.` : 'Get over the other line with much of yours out, then pull.', quiet: true }]; if (coins) rows.push({ text: `You earn ${coins} coins.`, quiet: true });
    o.menu((shut) => ({ id: ID, title: r.name, back: shut, rows: () => [...rows, { act: 'Once more', main: true, do: () => { shut(); begins(); } }, { act: 'Leave', do: shut }] })); shows();
  };
  return {
    offer: () => (now || laden() ? null : { id: ID, at: r.start, reach: 1.8, word: r.word, waits: 6, press: begins }),
    get on(): boolean { return !!now; },
    pin: () => { const best = saved.best[r.id], medal = medalOf(r.medals, best); return { id: ID, kind: 'activity', at: r.start, name: medal ? `${r.name}: ${NAMES[medal]}, ${kites(best!)}` : r.name, done: medal === 'gold' }; },
    draw(dt) { look.draw(dt, now); if (laden() !== had) { had = !had; shows(); } }, end: () => { deaf(); look.stop(); },
  };
}
export default {
  id: 'kite-fights',
  begin(o) {
    const { kiteFights } = o.ground; if (!kiteFights?.length) return; const all: ReturnType<typeof flown>[] = [], shows = (): void => { o.marks(all.flatMap((x) => (x.on ? [] : [x.pin()]))); o.offers(all.flatMap((x) => x.offer() ?? [])); };
    all.push(...kiteFights.map((r) => flown(o, r, shows))); shows(); return { draw(dt) { for (const x of all) x.draw(dt); }, end() { for (const x of all) x.end(); } };
  },
} satisfies Part;
