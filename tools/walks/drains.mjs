// The Drains, the first dungeon, for somebody of level 12 who has mission 6 behind him: down by the lid in the Black Streets, both gangs of the main drain and
// the crew at the sluice, with the water running every 16 s; the thing hidden in the side mouth; the page closed and opened again; and up into the street.
export const save = 'after-mission-6', as = { level: 12, coins: 100 }, size = { width: 1280, height: 720 };
const LID = [-58.2, 18.05, 148.58];
/** the water: how often the bell rang and it was let go, and whom it took along */
const hears = (w) => w.p.evaluate(() => { const o = window.one, g = o.game; if (window.heard?.of === g) return; const h = window.heard = { of: g, bell: 0, comes: 0, runs: 0, took: 0 }, was = g.sound.bind(g); g.sound = (n, p) => { if (n === 'bell') h.bell++; if (n === 'water_comes') h.comes++; if (n === 'water_runs' || n === 'flame_burst') h.runs++; return was(n, p); }; g.fight.on((e) => { if (e.type === 'thrown' || (e.type === 'scathed' && e.what === 'water')) h.took++; }); });
const water = (w) => w.p.evaluate(() => { const { of, ...h } = window.heard ?? {}; return h; });
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** he is in the drains: its floor is not the street's */
const under = (v) => v.ready && v.x !== undefined && Math.abs(v.x) < 9.5 && v.y > -1.5 && v.y < 1.5 && v.z > -6 && v.z < 42;

export default [
  ['down', 200, async (w) => {
    if (!await w.open()) return; if (!await w.arrives('black-streets/stop')) return;
    await w.put(LID, w.NORTH, 1500); let v = await w.until((q) => q.use, 6); if (!w.check('there is a way down at the lid, with its level', /12/.test(v.use ?? ''), w.text(v))) return;
    await w.key('KeyE'); v = await w.until(under, 70); w.check('he stands in the drain', under(v), w.text(v)); await w.wait(1500); w.say('   it says:', await w.words()); await hears(w);
  }],
  ['front', 110, async (w) => { await hears(w); await w.gang('drains.front', [3.7, 0.05, 5], w.SOUTH, { men: 3, pays: false }); w.say('   the water:', JSON.stringify(await water(w))); }],
  ['middle', 110, async (w) => { await hears(w); await heals(w); await w.gang('drains.middle', [3.7, 0.05, 17.5], w.SOUTH, { men: 3 }); const h = await water(w); w.check('the water was announced and came', h.bell > 1 && h.runs > 1 && h.comes === h.bell, JSON.stringify(h)); }],
  ['sluice', 110, async (w) => { await hears(w); await heals(w); await w.gang('drains.sluice', [3.7, 0.05, 32.5], w.SOUTH, { men: 2 }); }],
  ['find', 25, (w) => w.find([7.2, -0.25, 27.5], w.EAST, 'thing in the side mouth')],
  ['up', 90, async (w) => {
    await w.put([-2.9, 0.05, -3.9], w.WEST, 1200); let v = await w.until((q) => q.use, 5); if (!w.check('there is a way up at the rungs', !!v.use, w.text(v))) return;
    await w.key('KeyE'); v = await w.until((q) => q.ready && q.x !== undefined && q.y > 15, 70); w.check('he stands in the street by the lid', Math.hypot(v.x - LID[0], v.z - LID[2]) < 4, w.text(v));
  }],
  // (the page closed below: his save sets him at the lid again)
  ['again', 170, async (w) => {
    const goes = async () => { await w.put(LID, w.NORTH, 1200); await w.until((q) => q.use, 6); await w.key('KeyE'); return w.until(under, 70); };
    let v = await goes(); w.check('he goes down a second time', under(v), w.text(v)); await w.again('at the lid', LID);
    v = await goes(); w.check('and a third time, from his save', under(v), w.text(v)); v = await w.until((q) => q.men > 0, 5, 'drains.front'); w.check('the gang he has beaten stays beaten', under(v) && !v.men, w.text(v));
  }],
];
