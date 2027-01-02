// The gangs of a street are of the level the map prints over it, whoever comes: he stands on the Letter Walk (levels 16 to 18) and on the Kitchen Line (1 to 3) at levels 1, 7 and 15, and each
// man there has the level he is written with. At level 1 he also goes by all three gangs of the Letter Walk, where mission 2 leads him, and nobody comes for him. By script are only his level and where he stands.
//   node tools/walk-there.mjs levels-kept
export const save = 'square', as = { level: 1, coins: 0 };
/** slices of the Letter Walk and a deck of the Kitchen Line, each in sight of a gang and on the way by it */
const WALK = { name: 'The New Tower', levels: [16, 18], red: 12 }, LINE = { name: 'Kitchen Line', levels: [1, 3], red: -2 };
const gangs = (w, prefix) => w.p.evaluate((p) => { const { fight } = window.one.game, all = new Map(); for (const f of fight.foes) if (f.den?.startsWith(p) && f.alive) { const of = all.get(f.den) ?? { den: f.den, levels: [], awake: 0, at: null }; of.levels.push(f.level); of.awake += f.awake && !f.yielded ? 1 : 0; of.at ??= { ...f.pos }; all.set(f.den, of); } return [...all.values()]; }, prefix);
/** where each gang of that district has its pin, by the game's own marks */
const pins = (w, prefix) => w.p.evaluate((p) => window.one.mmo.marks.filter((m) => m.id.startsWith(p) && ['camp', 'elite'].includes(m.kind)).map((m) => ({ id: m.id, level: m.level, at: { ...m.at } })), prefix);
const is = (w, level) => w.p.evaluate((l) => { const { person } = window.one.visit.earner; Object.assign(person, { level: l, told: l, xp: 0 }); window.one.haul.shown = l; }, level);
const told = (w) => w.p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const stands = (level, where, prefix, spot, goesBy) => [`${where.name} at ${level}`, 420, async (w) => {
  await is(w, level); await w.put(prefix[0] === 'l' ? KITCHENS : LETTERS, 0, 2500); await w.put(spot, 0, 1500); const v = await w.is(); w.check(`he is of level ${level}`, v.level === level, w.text(v));
  const words = await told(w), all = await pins(w, prefix); w.say(`   pins: ${all.map((m) => `${m.id} ${m.level}`).join(', ') || 'none'}`);
  w.check('the district has its gangs on the map, each within its levels', all.length > 0 && all.every((m) => m.level >= where.levels[0] && m.level <= where.levels[1]), JSON.stringify(all.map((m) => m.level)));
  w.check('nothing says that gangs are of his level', !/matched|Gangs a|at your level/i.test(words));
  /* (the label under the compass, which stands there as long as he does: the large title is gone after three seconds) */
  const label = await w.p.evaluate(() => { const e = document.querySelector('.mmo-zone'); return { text: [...(e?.children ?? [])].map((c) => c.textContent).join(' '), red: !!e?.classList.contains('above') }; }), red = level <= where.red;
  w.check(`the map's label says ${where.name}, its levels${red ? ', in red' : ', and not in red'}`, label.text === `${where.name} Levels ${where.levels[0]} to ${where.levels[1]}` && label.red === red, `${label.text}${label.red ? ', in red' : ''}`);
  const met = new Map(); let came = '';
  for (const { at } of all) { await w.put([at.x, at.y + .1, at.z], 0, goesBy ? 6000 : 2500); for (const g of await gangs(w, prefix)) { met.set(g.den, g.levels); if (g.awake) came ||= g.den; } if (!goesBy) break; }
  w.say(`   men: ${[...met].map(([den, l]) => `${den} ${l.join(' ')}`).join(', ') || 'nobody'}`);
  w.check('every man he meets is within those levels', met.size > 0 && [...met.values()].flat().every((l) => l >= where.levels[0] && l <= where.levels[1]));
  if (goesBy) w.check('and nobody comes for him, in the middle of each gang', !came, came || 'nobody');
}];
const LETTERS = [96.9, 250.2, 95.4], KITCHENS = [-168.6, 250.3, -12];
export default [
  ['the page', 240, async (w) => { if (await w.open()) await w.wait(2500); }],
  stands(1, WALK, 'letter-walk.', LETTERS, true), stands(7, WALK, 'letter-walk.', LETTERS, true), stands(15, WALK, 'letter-walk.', LETTERS, false),
  stands(1, LINE, 'kitchen-line.', KITCHENS, false), stands(7, LINE, 'kitchen-line.', KITCHENS, false), stands(15, LINE, 'kitchen-line.', KITCHENS, false),
];
