// A room of his (Ground.home): what he has found stands on its shelf, what he has looked out over hangs on the wall, and he can look through it: how much of
// each place he has, and his best time in each race. Which room it is and where its shelf stands is the place's own data.
import { MEDALS } from '../../life/dash';
import { hiddenAll } from '../../life/hidden-all';
import { keptOf, medalsOf } from '../../life/home-kept';
import { type Found, homeLook } from '../../life/home-look';
import type { Row } from '../../menu/data';
import type { Part } from '../open';
import racesPart from '../parts/races';

const NAMES = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' } as const;
export default {
  id: 'home',
  async begin(o) {
    const { home } = o.ground; if (!home) return; const { moved } = home; if (moved && o.visit.quests.done(moved.after)) { let went = false; return { tick() { if (!went) { went = true; o.goes(moved.to, 'in'); } } }; }
    const all = await hiddenAll(), { won } = o.visit, races = o.visit.file.hero.get(racesPart), kept = keptOf(won.finds), medals = medalsOf(races.paid).sort((a, b) => MEDALS.indexOf(b.medal) - MEDALS.indexOf(a.medal));
    const found = kept.filter((k) => !k.view).map((k): Found => { const h = all.hidden.get(`${k.place}.${k.id}`); return h ? { look: h.look, paint: h.paint } : { look: 'parcels' }; });
    const look = await homeLook(home, found, kept.filter((k) => k.view).map((k) => `${k.place}.${k.id}`), medals.map((m) => m.medal)); o.game.scene.add(look.group);
    const rows = (shut: () => void): Row[] => {
      const out: Row[] = []; for (const [id, p] of all.places) { const n = kept.filter((k) => k.place === id && !k.view).length, v = kept.filter((k) => k.place === id && k.view).length; if (n || v) out.push({ text: `${p.name}: ${n} of ${p.hidden} hidden things${p.views.length ? `, ${v} of ${p.views.length} views` : ''}` }); }
      if (!out.length) out.push({ text: 'Nothing here yet. What you find in the city stands on this shelf.' });
      for (const { race, medal } of medals) { const of = all.races.get(race), best = races.best[race]; out.push({ text: `${of?.name ?? 'Another game'}: ${NAMES[medal]}${best === undefined || !of?.best ? '' : `, ${of.best(best)}`}`, quiet: true }); }
      return [...out, { act: 'Back', main: true, do: shut }];
    };
    o.offers([{ id: 'home', at: home.look, reach: 1.6, word: home.word, press: () => o.menu((shut) => ({ id: 'home', title: 'What you have found', back: shut, rows: () => rows(shut) })) }]);
    return { end: () => look.stop() };
  },
} satisfies Part;
