import { mission } from '../zone/mission-kit.mjs';
// Mission 8, The Burying, in the city by real keys: Kang is carried along the ledge, under the beam, past the guards and round the corner; the keys, the flowers; noon, the knock and
// the question; back in Temple Street the men with the hats, the roofs, the yard, Brother Shek and his lamp. He loses once in the street and once to Shek; the page is opened again at the wall.
const HANDS = 'tests/one/m8-keys.ts', HEAD = [-103.64, 110.05, -20.62], BESIDE = [-125.07, 110.05, 13.05], NOON = [174.53, 192.05, 64], BACK = [-148.04, 110.05, 39.22];
const M = mission({ id: 'm8', hands: HANDS, begins: {
  'only forward': ['temple', 'roofs', BACK], 'carry to flowers': ['carry', 'carry', HEAD], 'at the wall again': ['flowers', 'flowers', HEAD], 'flowers to sit': ['flowers', 'flowers', HEAD], 'sit to hats': ['sit', 'sit', NOON], 'beaten in the street': ['hats', 'hats', BESIDE], 'hats to roofs': ['hats', 'hats', BESIDE],
  'roofs to temple': ['temple', 'roofs', BACK], 'temple to shek': ['temple', 'temple', BACK], 'beaten by Shek': ['shek', 'shek', BACK], 'shek to lamp': ['shek', 'shek', BACK], 'lamp to end': ['lamp', 'lamp', BACK],
} });
/** from one stretch to the next he goes on his own feet: here he is set down there, and presses what it says (the ways between are walked by their districts' walks) */
const goesOn = (name, at, beat) => [name, 90, async (w) => {
  let s = await M.story(w); for (const end = Date.now() + 30_000; Date.now() < end && (s.black || s.plays);) { await w.wait(300); s = await M.story(w); } w.check('his hands are his own again', !s.plays && !s.black, JSON.stringify(s));
  await w.p.evaluate(([x, y, z]) => { window.one.game.put({ at: { x, y: y + 0.1, z }, facing: 0 }); }, at); await w.wait(6000); await w.key('KeyE'); for (const end = Date.now() + 40_000; Date.now() < end;) { s = await M.story(w); const on = await w.p.evaluate(() => window.one.visit.file.mine.live.get('beat')?.at['m8 amid'] === 'yes'); if (on && !s.black) break; await w.wait(400); }
  w.check(`he goes on with ${beat}`, s.beat === beat, `${JSON.stringify(s)} ${w.text(await w.is())}`);
}];
/** Over the roofs with nothing but the key forward, and the jump when he hangs by his hands: he falls into every gap, and is on the last roof all the same. (No guard stands in his way here: they are fought in 'roofs to temple') */
const forward = async (w) => {
  const at = () => w.p.evaluate(() => { const { game } = window.one, { x, y, z } = game.hero.pos; for (const f of [...game.fight.foes]) game.fight.remove(f); return { x: x + 78, y: y - 194, z: z - 112, up: game.hero.grounded, hangs: game.hero.st === 'hang' }; }); let falls = 0, low = false, q = await at(), from = '';
  await w.p.keyboard.down('KeyW'); try { for (const end = Date.now() + 100_000; Date.now() < end && !(q.z < -50.4 && q.y > 5 && q.up);) { await w.wait(60); q = await at(); if (q.hangs) { await w.key('Space', 80); await w.wait(700); continue; } if (q.y < 2.6 && !low) { low = true; falls++; } else if (q.y > 4 && low) { low = false; from += ` ${q.x.toFixed(1)},${q.y.toFixed(1)},${q.z.toFixed(1)}`; } } } finally { await w.p.keyboard.up('KeyW'); }
  w.check('who only runs forward comes to the last roof, after three falls from each at most', q.z < -50.4 && q.y > 5 && falls <= 9, `${falls} falls, up again at${from}, now ${q.x.toFixed(1)}, ${q.y.toFixed(1)}, ${q.z.toFixed(1)}`);
}; forward.opens = true; /* (what comes after it begins from its own save) */
export const save = 'night-market', url = M.page, brings = [HANDS];
export default M.parts([
  ['only forward', 130, forward],
  M.plays('carry', 'flowers', 220),
  M.again('at the wall again', 150),
  M.plays('flowers', 'sit', 200),
  goesOn('to noon', NOON, 'sit'),
  M.plays('sit', 'hats', 200),
  goesOn('back to the street', BESIDE, 'hats'),
  M.beaten('beaten in the street', 150),
  M.plays('hats', 'roofs', 300),
  M.plays('roofs', 'temple', 240),
  M.plays('temple', 'shek', 120),
  M.beaten('beaten by Shek', 180),
  M.plays('shek', 'lamp', 400),
  M.plays('lamp', 'end', 160),
  M.ends(),
]);
