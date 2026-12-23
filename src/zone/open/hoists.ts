// The bowl lifts of a place (Ground.hoists): he holds the button and pulls a tray up its rope, lets go in time, and it comes to rest at the window, where it is
// taken (src/life/hoist.ts). So many bowls until the clock is out. The most he ever got up there and his medals lie in the save beside the races'. Where it hangs
// and what it is called is the place's own data.
import type { Lens, Playing } from '../../../pages/one/types';
import { Hoist, LOADS, MEDALS, medalOf, type HoistAt } from '../../life/hoist';
import { HoistLook } from '../../life/hoist-look';
import type { Row } from '../../menu/data';
import type { Mark } from '../../mmo/state';
import type { Offer, Part, Zone } from '../open';
import racesPart from '../parts/races';
import { Props } from '../stories/props';

const NAMES = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' } as const;
/** s after the clock is out, before the result; m from the rope: further off he has left it; s that the lens needs to its place */
const REST = 1.1, AWAY = 2.4, GOES = 0.6, /** m over the tray that the lens looks at */ LEADS = 1.9;
const bowls = (n: number): string => (n === 1 ? '1 bowl' : `${n} bowls`);
function lift(o: Zone, r: HoistAt, shows: () => void): { readonly on: boolean; offer(): Offer | null; pin(): Mark; draw(dt: number): void; end(): void } {
  const { game, visit, mmo, haul } = o, ID = `hoist ${r.id}`, saved = visit.file.hero.get(racesPart), look = new HoistLook(r, new Props(game)); let now: Hoist | null = null, blows = 0, had = false;
  /** he carries somebody: his hands are full */ const laden = (): boolean => game.hero.people.length > 0;
  const deaf = o.fight.on((e) => { if (e.type === 'hit' || e.type === 'hurt') blows++; });
  const off = (why: string): 'lost' => { mmo.note({ type: 'say', text: why }); return 'lost'; };
  const begins = (): void => {
    const q = new Hoist(r, r.loads); let rest = 0, zoom = 0, creaks = 0, seen = 0;
    /* (the lens rides up beside the tray: below it sees his hands on the rope, at the top the window and whoever waits there) */
    /* (it goes up with the tray, so that tray, rope and window are large in the picture, and sees further up than the lightest load runs on) */
    const eye = (dt: number): Lens => {
      seen += (q.high - seen) * (1 - Math.exp(-dt * 6)); const tall = game.camera.aspect < 1, far = tall ? 1.25 : 1, y = r.tray.y + seen, e = { x: r.tray.x + (r.eye.x - r.tray.x) * far, y: y + 0.9, z: r.tray.z + (r.eye.z - r.tray.z) * far }, x = e.x - r.to.x, z = e.z - r.to.z;
      return { eye: e, look: { yaw: Math.atan2(x, z), pitch: Math.atan2(y + LEADS - e.y, Math.hypot(x, z)) }, fov: tall ? 72 : 58 };
    };
    const playing: Playing = {
      hands: 'all', stop() { now = null; shows(); },
      tick(dt) {
        const p = game.hero.pos; if (blows) return off('You are in a fight. The cook takes the rope.'); if (Math.hypot(p.x - r.start.x, p.z - r.start.z) > AWAY) return off('You have left the rope. The cook takes it.'); if (q.over) return (rest += dt) > REST ? 'done' : 'on';
        const told = q.tick(dt, game.hand.isHeld('interact')), up = { x: r.tray.x, y: r.tray.y + q.high, z: r.tray.z };
        if (told === 'taken') game.sound('coin', up); else if (told === 'tipped') { game.sound('splash', up); mmo.note({ type: 'say', text: 'Into the wheel, and over it goes.' }); } else if (told === 'over') { game.sound('gong'); o.soon(); }
        if (q.speed > 0.4 && (creaks += q.speed * dt) > 1.3) { creaks = 0; game.sound('rustle', r.start); } return 'on';
      },
      get count() { return `${bowls(q.given)}, ${Math.ceil(q.left)} s`; },
      get prompt() { if (q.over || q.does !== 'hangs') return null; return { press: 'interact' as const, text: q.off > 0 ? 'Too high: let it sink' : `${LOADS[q.load].name}: hold to pull, let go before the window` }; },
      lens(dt) { zoom += dt / GOES; return zoom < 0.25 ? null : eye(dt); },
    };
    if (!o.plays(playing, (how) => { if (how === 'done') result(q); })) return; now = q; blows = 0; game.put({ at: r.start, facing: r.facing }); shows();
  };
  const result = (q: Hoist): void => {
    const was = saved.best[r.id], medal = medalOf(r.medals, q.given), day = o.clock.day(), key = (m: string): string => `${r.id}.${m}`, fresh = medal ? MEDALS.slice(0, MEDALS.indexOf(medal) + 1).filter((m) => saved.paid[key(m)] === undefined) : []; let xp = 0, coins = 0;
    if (q.given && (was === undefined || q.given > was)) saved.best[r.id] = q.given; for (const m of fresh) { const p = visit.earner.errand('job'); xp += p.xp; coins += p.coins; saved.paid[key(m)] = day; }
    if (xp || coins) haul.gives({ xp, coins }, 'round'); o.soon();
    const next = MEDALS.find((m) => q.given < r.medals[m]), rows: Row[] = [{ text: `${bowls(q.given)} at the window. ${medal ? `${NAMES[medal]} medal.` : 'No medal this time.'}` }, { text: was !== undefined && was >= q.given ? `Your best is ${bowls(was)}.` : next ? `${NAMES[next]} is for ${bowls(r.medals[next])}.` : 'A new best.', quiet: true }];
    if (q.spilt) rows.push({ text: `${q.spilt === 1 ? 'One tray' : `${q.spilt} trays`} tipped over in the wheel.`, quiet: true }); if (coins) rows.push({ text: `You earn ${coins} coins.`, quiet: true });
    o.menu((shut) => ({ id: ID, title: r.name, back: shut, rows: () => [...rows, { act: 'Once more', main: true, do: () => { shut(); begins(); } }, { act: 'Leave', do: shut }] })); shows();
  };
  return {
    offer: () => (now || laden() ? null : { id: ID, at: r.start, reach: 1.8, word: r.word, waits: 6, press: begins }),
    get on(): boolean { return !!now; },
    pin: () => { const best = saved.best[r.id], medal = medalOf(r.medals, best); return { id: ID, kind: 'activity', at: r.start, name: medal ? `${r.name}: ${NAMES[medal]}, ${bowls(best!)}` : r.name, done: medal === 'gold' }; },
    draw(dt) { look.draw(dt, now); if (laden() !== had) { had = !had; shows(); } }, end: () => { deaf(); look.stop(); },
  };
}
export default {
  id: 'hoists',
  begin(o) {
    const { hoists } = o.ground; if (!hoists?.length) return; const all: ReturnType<typeof lift>[] = [], shows = (): void => { /* (not while he plays it: the mark would hang over what he has to watch) */ o.marks(all.flatMap((x) => (x.on ? [] : [x.pin()]))); o.offers(all.flatMap((x) => x.offer() ?? [])); };
    all.push(...hoists.map((r) => lift(o, r, shows))); shows(); return { draw(dt) { for (const x of all) x.draw(dt); }, end() { for (const x of all) x.end(); } };
  },
} satisfies Part;
