// Do things to be found open, in three districts? On 23 December 2026 one bag in a paint that does not exist had switched off every find and view of the city,
// and no test had seen it. The page's own console is read too: whatever it says "the city goes on without" makes the walk fail.
export const save = 'after-mission-6', as = { level: 9, coins: 300 };
const found = (w) => w.p.evaluate(() => (window.one.mmo.area?.found ?? []).map((f) => `${f.word} ${f.have} of ${f.of}`).join(', '));
const ring = (deg, r) => [120 + Math.cos(deg * Math.PI / 180) * r, 103.05, 140 - Math.sin(deg * Math.PI / 180) * r];

export default [
  ['square', 150, async (w) => {
    await w.arrives('dragon-gate/stop'); await w.wait(2500); w.say('   before:', await found(w)); await w.find([-2.4, 250.05, 142.95], w.SOUTH, 'bundle behind the temple'); await w.find([-18.3, 250.05, 97.1], w.SOUTH, 'bag by the tea house');
    await w.put([-9.65, 250.05, 117.6], w.EAST, 1200); const v = await w.until((q) => /Look out/.test(q.use ?? ''), 5); w.check('there is a view to look at on the square', /Look out/.test(v.use ?? ''), w.text(v)); w.say('   after:', await found(w));
  }],
  // (its foot is asked of the page: the chest stands on the small house's roof)
  ['red-door', 100, async (w) => { await w.arrives('red-door/stop'); await w.wait(2500); const { y } = await w.is(); await w.find([145.46, y + 5.95, 25.86], w.SOUTH, 'chest on the small roof'); w.say('   after:', await found(w)); }],
  ['drowned-market', 100, async (w) => {
    await w.arrives('drowned-market/stop'); await w.wait(2500); await w.find(ring(-7.6, 40.5), 82.4 * Math.PI / 180, 'find in the passage'); await w.find(ring(-97.5, 39.8), -7.5 * Math.PI / 180, 'find in the yard'); w.say('   after:', await found(w));
  }],
];
