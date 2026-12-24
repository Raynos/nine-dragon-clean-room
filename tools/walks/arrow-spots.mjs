// Places where the gold arrow once led him wrong, each for itself: from a little before it, by the W key, after nothing but the arrow, till he is well past it. The whole road
// (square-to-black-streets.mjs) comes by all of them too, but takes a quarter of an hour, and by which side he comes to a corner is chance.
export const save = 'after-mission-6', as = { level: 10, coins: 100 };
const GOAL = 'arrow-spots', SQUARE = { x: 1.2, y: 250.05, z: 87.6 };
/** he looks along the arrow, as whoever follows it does; his life is given back: it is the way that is asked about */
const look = (w, goal) => w.p.evaluate(([id, at]) => {
  const { game, mmo } = window.one, { hero, cam, fight: { fighter } } = game; fighter.hp = fighter.maxHp;
  mmo.log(id, [{ id, name: 'On foot', kind: 'side', state: 'running', lines: [{ text: 'Go there on foot' }], at }]); mmo.followed = id;
  const r = mmo.roads.find(({ goal: g }) => g.x === at.x && g.y === at.y && g.z === at.z), { x, y, z } = hero.pos; if (r) cam.yaw = Math.atan2(x - r.at.x, z - r.at.z);
  return { x, y, z, st: hero.st, left: r?.long ?? null, next: r ? [r.at.x, r.at.y, r.at.z].map((v) => +v.toFixed(1)) : null };
}, [GOAL, goal]);
const said = (v) => `${v.x.toFixed(1)}, ${v.y.toFixed(1)}, ${v.z.toFixed(1)} ${v.st}, ${v.left?.toFixed(0)} m left, the arrow at ${v.next}`;
/** from `at` after the arrow for at most `secs`, till `past` says he is by; `high`: over that height he has no business */
const after = async (w, what, at, past, { secs = 20, high = Infinity, goal = SQUARE } = {}) => {
  await w.put(at, 0, 1200); await look(w, goal); await w.wait(1500); let v = await look(w, goal), t = 0, top = v.y, told = 0, hangs = 0; w.say(`   ${what}:`, said(v)); await w.p.keyboard.down('KeyW');
  for (; t < secs && !past(v); t += .05) { await w.wait(50); v = await look(w, goal); top = Math.max(top, v.y); /* (he hangs from an edge: the prompt says how to let go) */ hangs = v.st === 'hang' ? hangs + .05 : 0; if (hangs > 3.5) { hangs = 0; const says = await w.p.evaluate(() => document.querySelector('.hint-box:not([hidden])')?.textContent ?? 'nothing'); await w.key('ShiftLeft', 60); w.check('the prompt says how to let go of an edge', /Let go/.test(says), says); } if (t - told >= .5) { told = t; w.say('    ', t.toFixed(1), said(v)); } }
  await w.p.keyboard.up('KeyW'); return w.check(what, past(v) && top < high, `${t.toFixed(1)} s, highest ${top.toFixed(1)}; ${said(v)}`);
};
export default [
  ['there', 60, (w) => w.arrives('the-well/stop')],
  // The Well's terrace stands 5 m over the street, and its wall can be run up: the corner of the way lies close to it
  ['under', 170, async (w) => { for (const at of [[-28, 211.1, 25], [-26.5, 211.1, 30.5], [-23.5, 211.1, 31], [-24.5, 211.1, 29.5]]) await after(w, `under The Well's terrace from ${at[0]}, ${at[2]}`, at, (v) => v.x > 0 && v.y < 212.5, { high: 213.5 }); }],
  // and from up there the way down began with a corner straight below him: he turned on the spot without end
  ['off', 120, async (w) => { for (const at of [[-12.5, 216.5, 39], [-9.5, 216.5, 37.7], [-15, 216.5, 36]]) await after(w, `down from The Well's terrace from ${at[0]}, ${at[2]}`, at, (v) => v.y < 212 && v.x > -6); }],
  // The two ledges in Sparrow Town he fell on to in mission 19, behind a house: the arrow showed the stair on the other side of its wall, and he stood there. By the arrow alone down to the travel stop, wherever that takes him
  ['ledge', 200, async (w) => { if (!(await w.arrives('sparrow-town/stop'))) return; const { x, y, z } = await w.is(); await after(w, 'off the ledge under Station Road', [201, 184.5, 183.8], (v) => Math.hypot(v.x - x, v.z - z) < 6 && Math.abs(v.y - y) < 3, { secs: 170, goal: { x, y, z } }); }],
  ['roof', 200, async (w) => { if (!(await w.arrives('sparrow-town/stop'))) return; const { x, y, z } = await w.is(); await after(w, "off the shop's roof under it", [203.5, 133.5, 183.9], (v) => Math.hypot(v.x - x, v.z - z) < 6 && Math.abs(v.y - y) < 3, { secs: 170, goal: { x, y, z } }); }],
  ['alley', 120, async (w) => { if (!(await w.arrives('sparrow-town/stop'))) return; const { x, y, z } = await w.is(); await after(w, 'off the shop roof at the bottom', [199.2, 73.2, 183.9], (v) => v.y < 66 || Math.hypot(v.x - x, v.z - z) < 6 && Math.abs(v.y - y) < 3, { secs: 90, goal: { x, y, z } }); }],
];
