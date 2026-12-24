// Does a district have what its card says? Every counter where one can trade, in all 24 districts: it has a keeper, E opens it, and a thing is bought and paid for (at a mender's and a tailor's it is
// enough that the window opens). He is set down before each by script, and the save is made. (Contracts: what-the-cards-pay.mjs.)
//
//   node tools/walk-there.mjs what-the-cards-say main counters-1       (and -2, -3, -4, side by side)
export const save = 'all-over', as = { level: 20, coins: 90000 };
/** [the street, whose counter, the travel stop next to it, where he stands, looking (rad)] */
const COUNTERS = [
  ['black-streets-west', 'trader', 'black-streets-west/stop', [-67.72, 18.08, 114.67], 1.69],
  ['black-streets', 'trader', 'black-streets/stop', [-51.83, 18.05, 131.52], 1.43],
  ['cloud-gardens', 'bench', 'cloud-gardens/stop', [214.9, 412.05, -118.35], 0.0],
  ['coffin-river', 'smith', 'coffin-river/stop', [-82.45, 113.57, -146.4], -1.57],
  ['coffin-row', 'bench', 'coffin-row/stop', [-91.69, 158.14, -67.49], -1.57],
  ['dragon-gate', 'smith', 'dragon-gate/stop', [20.15, 250.05, 130.27], 1.57],
  ['dragon-gate', 'tailor', 'dragon-gate/stop', [20.15, 250.05, 136.31], 1.57],
  ['drowned-market', 'trader', 'drowned-market/stop', [157.22, 103.05, 128.69], 1.87],
  ['dyers-hall', 'trader', 'dyers-hall/stop', [5.4, 211.05, 96.9], -3.14],
  ['engine-row', 'smith', 'engine-row/stop', [-237.85, 450.1, -118.39], -3.14],
  ['first-station', 'trader', 'first-station/stop', [-57.6, 7.25, -16.6], 1.57],
  ['foundry', 'smith', 'foundry/stop', [-55.1, 65.08, 119.23], 1.59],
  ['four-towers', 'trader', 'four-towers/stop', [147, 330.05, -139.22], 0.0],
  ['goodnight-bridge-west', 'smith', 'goodnight-bridge/stop', [-141.5, 337.8, -57.55], 0.0],
  ['goodnight-bridge', 'trader', 'goodnight-bridge/stop', [-37.75, 337.8, -66.6], -1.57],
  ['hanging-galleries', 'smith', 'hanging-galleries/stop', [105.55, 263.36, 95.11], -1.28],
  ['hanging-village', 'bench', 'hanging-village/stop', [-174.54, 346, -121.2], -1.57],
  ['hum-street', 'bench', 'hum-street/stop', [74.62, 215.05, -156], 1.57],
  ['kitchen-line', 'bench', 'kitchen-line/stop', [-149.93, 250.14, -42.66], -2.34],
  ['kite-roofs', 'tailor', 'kite-roofs/stop', [173.9, 395.12, -155.8], 1.57],
  ['letter-walk', 'trader', 'letter-walk/stop', [90.89, 250.09, 105.16], 0.69],
  ['mill-roofs', 'smith', 'mill-roofs/stop', [155.36, 457.73, -176.94], -1.6],
  ['night-market', 'trader', 'night-market/stop', [-7, 226.05, 90.15], 0.0],
  ['red-door', 'tailor', 'red-door/stop', [177.41, 192.05, 65.42], 2.32],
  ['ring-above', 'trader', 'white-wards/travel', [-5.02, 362.28, -111.41], 3.01],
  ['ring-foot', 'tailor', 'ring-foot/stop', [3.83, 244.84, -117.81], 0.13],
  ['riverside', 'trader', 'riverside/stop', [-68.75, 64.05, -79.34], -1.8],
  ['round-hall', 'trader', 'round-hall/stop', [19.18, 4.19, -3.12], -1.18],
  ['sparrow-town', 'trader', 'sparrow-town/stop', [193.4, 103.05, 199.22], 1.6],
  ['station-road', 'trader', 'station-road/travel', [178.01, 250.27, 1.06], 2.53],
  ['tea-terraces', 'smith', 'tea-terraces/stop', [229.45, 408.55, -4.14], 2.4],
  ['temple-street', 'trader', 'temple-street/stop', [-124.81, 110.05, 4.07], -2.12],
  ['the-well', 'trader', 'the-well/stop', [-7.75, 211.05, 40.37], -0.27],
  ['west-market', 'trader', 'west-market/stop', [-212.76, 250.05, 99.74], -1.82],
  ['white-wards', 'bench', 'white-wards/travel', [-3.39, 325.34, -161.19], -3.01],
];
const counters = (n) => async (w) => {
  for (const [street, who, stop, at, facing] of COUNTERS.filter((_, i) => i % 4 === n)) {
    const what = `${street}: the ${who}`; await w.arrives(stop); await w.put(at, facing, 6000);
    const v = await w.until((q) => q.use, 12); if (!w.check(`${what} is there`, !!v.use, w.text(v))) continue;
    await w.key('KeyE'); await w.wait(1500); const says = JSON.stringify(await w.words()); w.say('   it says:', says);
    /* (a coat once bought costs nothing at the next tailor's) */ if (who === 'bench' || who === 'tailor') { w.check(`${what} opens`, /improve|better|sell|nothing|new cloth/i.test(says), says.slice(0, 120)); await w.key('Escape'); await w.wait(800); continue; }
    /* (who wears the best already is told that there is nothing for him) */ if (/Nothing here today/.test(says) && v.coins < 90000) { w.check(`${what} opens, and has nothing better than what he wears`, true); await w.key('Escape'); await w.wait(800); continue; }
    await w.press('Buy for');
    const is = await w.until((q) => q.coins < v.coins, 6); w.check(`${what} sells him a thing`, is.coins < v.coins, `${v.coins} to ${is.coins} coins`);
    await w.key('Escape'); await w.wait(800);
  }
};
export default [
  ['stands', 60, (w) => w.arrives('dragon-gate/stop')],
  ...[0, 1, 2, 3].map((n) => [`counters-${n + 1}`, 600, counters(n)]),
];
