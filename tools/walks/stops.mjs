// Somebody who has just begun goes to every travel stop of the city, one after the other by the map (all are open from the first minute): does he come out at that very stop, does he stay there (no floor gone, no border that fetches him back), and
// does he stand there again when the page was closed at it? Three parts, each with every third stop, so that two walks can share them.
const PARTS = 3, far = (v, m) => Math.hypot(v.x - m.x, v.y - m.y, v.z - m.z);
/** the stops on his map, with the mark each has */
const stops = (w) => w.p.evaluate(() => { const { mmo, game } = window.one; return mmo.city.stops.filter((s) => game.marks[s.id]).map((s) => { const { x, y, z } = game.marks[s.id].at; return { id: s.id, name: s.name, x, y, z }; }); });
const part = (n) => async (w) => {
  const mine = (await stops(w)).filter((_, i) => i % PARTS === n); w.say(`   ${mine.map((s) => s.id).join(', ')}`); w.check('there are stops to try', mine.length > 2);
  for (const s of mine) {
    if (!(await w.arrives(s.id))) continue; let most = 0, low = Infinity, v = {};
    for (let i = 0; i < 25; i++) { await w.wait(200); v = await w.is(); if (v.x === undefined) continue; most = Math.max(most, far(v, s)); low = Math.min(low, v.y); }
    const { says, of, names } = await w.p.evaluate(() => { const { mmo: { area }, game } = window.one, here = window.__city?.dress.zoneAt(game.hero.pos) ?? null, f = here?.finds; return { says: area?.name ?? null, of: area && area.id === here?.id ? area.found.map((x) => x.of) : [], names: f ? [f.views.length, f.hidden.length] : [] }; });
    w.check(`${s.name}: what is to be found there is on his map`, names.every((n, i) => of[i] >= n), `views and finds: the district names ${names.join(' and ') || 'none'}, his map has ${of.join(' and ') || 'none'}`);
    w.check(`${s.name}: he stays there for 5 s`, most < 1.5 && low > s.y - 1, `farthest ${most.toFixed(2)} m, the map says ${says}, ${w.text(v)}`);
    await w.again(s.name);
  }
};
export default [
  ['open', 150, async (w) => { await w.open('?city=city'); const n = (await stops(w)).length; w.check('every open district has its stop on a new player\'s map', n >= 24, `${n} stops`); }],
  ...Array.from({ length: PARTS }, (_, n) => [`every-third-${n + 1}`, 900, part(n)]),
];
