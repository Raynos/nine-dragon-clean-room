// From the Night Market to Red Door on foot by somebody who knows nothing but the arrow: he goes to where it points, and from there to where it points next. He has done One Hand, and the main quest
// sends him to Red Door. He is given his life back all along, for it is the way that is asked about and not the fights on it. (On an upright phone: by-the-arrow-touch.mjs)
export const save = 'night-market';

/** where the arrow points, what the tracker says of it, and how far he is from the goal */
const lead = (w) => w.p.evaluate(() => {
  const { mmo, game } = window.one, q = mmo.quests.find((x) => x.id === 'onward red-door'); if (!q?.at) return null; if (mmo.followed !== q.id) mmo.followed = q.id; game.fight.fighter.hp = game.fight.fighter.maxHp;
  const p = game.hero.pos, r = mmo.road(q.at), at = r?.at ?? q.at, far = (a) => Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z);
  return { at: { x: at.x, y: at.y, z: at.z }, road: !!r, long: r ? Math.round(r.long) : null, name: r?.name ?? '', goal: { x: q.at.x, y: q.at.y, z: q.at.z }, left: far(q.at), here: mmo.area?.name ?? '' };
});
/** what he sees of it: the tracker's words, and whether the arrow stands inside the picture */
const sees = (w) => w.p.evaluate(() => {
  const by = [...document.querySelectorAll('.mmo-by')].map((e) => e.textContent), far = [...document.querySelectorAll('.mmo-far')].map((e) => e.textContent), all = [...document.querySelectorAll('.goal')].map((e) => [e.className, e.textContent.trim(), e.getBoundingClientRect()]).filter(([, , r]) => r.width);
  return { by, far, arrows: all.map(([c, t, r]) => `${c}: ${t} at ${Math.round(r.x)}, ${Math.round(r.y)}`), inside: all.length > 0 && all.every(([, , r]) => r.x >= 0 && r.y >= 0 && r.right <= innerWidth && r.bottom <= innerHeight) };
});
/** `step(w, at, until)`: he goes straight at it, some seconds at most, or until that */
export const parts = (step) => {
  let been = '', stuck = null, there = false, goal = null;
  const on = async (w, secs) => {
    const end = Date.now() + secs * 1000; let l = await lead(w), still = Date.now(), was = await w.is(), lost = 0; if (!w.check('the main quest leads to Red Door', !!l, l ? JSON.stringify(l) : await w.words(300))) return false;
    while (l && l.left > 4 && Date.now() < end) {
      if (!l.road) lost++; if (l.here !== been) { been = l.here; w.say(`   ${l.here || 'nowhere'}: ${l.long} m on foot, by way of ${l.name || 'nothing more'}`, w.text(await w.is())); }
      const to = l.at, begun = Date.now(); goal = l.goal; await step(w, to, async () => { const n = await lead(w); return !n || Math.hypot(n.at.x - to.x, n.at.y - to.y, n.at.z - to.z) > 0.6; });
      if (Date.now() === begun) await w.wait(100); /* (he stands on it already: the page's time goes on all the same) */
      const v = await w.is(); if (Math.hypot(v.x - was.x, v.y - was.y, v.z - was.z) > 1.5) { was = v; still = Date.now(); } else if (Date.now() - still > 12_000) { stuck = `${w.text(v)}; the arrow points at ${to.x.toFixed(1)}, ${to.y.toFixed(1)}, ${to.z.toFixed(1)}`; break; }
      l = await lead(w);
    }
    if (lost) w.say(`   ${lost} times there was no way on foot to go by`); w.check('the arrow never leaves him standing', !stuck, stuck ?? w.text(await w.is()));
    // (the quest is done with as soon as he is past Red Door's gate: then nothing leads him any more. The map names the terrace three metres further on)
    const named = async () => (await w.p.evaluate(() => window.one.mmo.area?.name)) === 'Red Door';
    if (!l && goal) for (let i = 0; i < 6 && !(there = await named()); i++) await step(w, goal, named); else if (l) there = l.left <= 4; return there;
  };
  return [
    ['opens', 200, async (w) => { if (!(await w.open())) return; await w.wait(3000); const l = await lead(w); w.check('there is a way on foot from where he stands', !!l?.road, JSON.stringify(l)); await w.wait(600); const s = await sees(w); w.say('   he sees', JSON.stringify(s)); w.check('the arrow stands inside the picture', s.inside); }],
    ['first', 290, async (w) => { await on(w, 270); }],
    ['second', 290, async (w) => { if (there) return void w.say('   he is there already'); if (stuck) return void w.check('he goes on', false, stuck); await on(w, 270); w.say('   he sees', JSON.stringify(await sees(w))); }],
    ['third', 290, async (w) => { if (stuck) return void w.check('he comes to Red Door', false, stuck); if (!there) await on(w, 270); w.check('he comes to Red Door by the arrow alone', there, w.text(await w.is())); }],
    ['square', 120, async (w) => { if (!(await w.arrives('dragon-gate/stop'))) return; await w.wait(2500); const l = await lead(w); w.say('   on the square:', JSON.stringify(l), JSON.stringify(await sees(w))); w.check('on the square the arrow shows a way on foot, not the straight line through the rock', !!l && (l.road && Math.abs(l.at.y - 250) < 3), JSON.stringify(l)); }],
  ];
};
export default parts((w, { x, z }, until) => w.e.walk(x, z, 0.3, 4, { flat: true, until }));
