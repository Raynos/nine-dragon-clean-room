// Does a contract pay as the card says? The first one of ten districts that ask for no board: the men stand there, he beats them, and it is paid. He is set down before each by script.
// (Whoever has none behind him is given them in the order of the list; the counters are in what-the-cards-say.mjs.)
//
//   node tools/walk-there.mjs what-the-cards-pay main one       (and two, beside it)
export const save = 'after-mission-6', as = { level: 18, coins: 300 };
/** [the district, its stop, the gang of its first contract, where they stand, how many] */
const JOBS = [
  ['kitchen-line', 'kitchen-line/stop', 'kitchen-line.tap', [-183, 250.3, 16.8], 3],
  ['coffin-row', 'coffin-row/stop', 'coffin-row.emptying', [-91.2, 150.2, -69], 3],
  ['hum-street', 'hum-street/stop', 'hum-street.contractors', [73.9, 215.2, -128.2], 3],
  ['west-market', 'west-market/stop', 'west-market.toll', [-217.6, 250.3, 137.6], 3],
  ['foundry', 'foundry/stop', 'foundry.cutters', [-70.2, 65.2, 151.4], 3],
  ['white-wards', 'white-wards/travel', 'white-wards.list', [-22.6, 343.6, -142.6], 4],
  ['goodnight-bridge', 'goodnight-bridge/stop', 'goodnight-bridge.blades', [23, 337.9, -61], 3],
  ['four-towers', 'four-towers/stop', 'four-towers.names', [133, 330.3, -169.4], 3],
  ['cloud-gardens', 'cloud-gardens/stop', 'cloud-gardens.yard', [217.6, 412.2, -134.6], 3],
  ['hanging-village', 'hanging-village/stop', 'hanging-village.thieves', [-176.9, 339.9, -96.2], 3],
];
const jobs = (n) => async (w) => { for (const [street, stop, den, at, men] of JOBS.filter((_, i) => i % 2 === n)) { w.say(`   ${street}`); /* (the next one in the list goes by how many he has done anywhere: he comes to each as one who has done none) */ await w.p.evaluate(() => { const jobs = window.one.visit.file.hero.live.get('jobs'); if (jobs) jobs.done = 0; }); await w.arrives(stop); await w.gang(den, at, w.SOUTH, { men }); } };
export default [['stands', 60, (w) => w.arrives('dragon-gate/stop')], ['one', 700, jobs(0)], ['two', 700, jobs(1)]];
