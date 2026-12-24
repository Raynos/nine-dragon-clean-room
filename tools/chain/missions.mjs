// The main quest from end to end (tools/walks/the-chain.mjs, .github/workflows/chain.yml): whose hands play which mission.
/** by mission: the file, and what it is called in there */
export const HANDS_OF = Object.fromEntries(Object.entries({
  1: 'm1-keys', 2: 'm2-keys', 3: 'm3-keys', 4: 'm4-hands plays4', 5: 'm5-keys', 6: 'm6-keys', 7: 'm7-keys', 8: 'm8-keys', 9: 'm9-hands', 10: 'm10-hands', 11: 'm11-keys', 12: 'm12-hands plays12',
  13: 'm13-hands', 14: 'm14-hands', 15: 'm15-hands', 16: 'm16-hands plays16', 17: 'm17-hands', 18: 'm18-keys', 19: 'm19-keys', 20: 'm20-keys',
}).map(([n, x]) => { const [file, name = 'plays'] = x.split(' '); return [`m${n}`, [`tests/one/${file}.ts`, name]]; }));
/** Missions whose hands ask a module of the running game what is going on. The public game gives no module out, so they'd play in a build of the very commit that is public, with the hands in it. Since e02c2fca9
 *  no hands need that any more: all twenty play the public game itself. Whoever writes hands that do names the mission here */
export const BUILT = /** @type {string[]} */ ([]);
/** s by the wall clock that a mission usually takes from save to save, as the long runs have shown it; for the others a quarter of an hour. At twice that a piece says that it is slow, at three times it ends */
export const usual = (id) => ({ m2: 600, m8: 2100, m9: 330, m10: 980, m11: 320, m12: 410, m13: 680, m14: 340, m15: 1500, m17: 1320, m18: 1260 })[id] ?? 900;
