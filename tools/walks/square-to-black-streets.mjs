// The whole road through the lower city in one go: from the start square on foot to the Black Streets, 230 m down, by the W key, after nothing but the gold arrow; and back up. No quest leads all that
// way, so the walk writes a goal into the log and follows it, as if he had one there. His life is given back as he goes: it is the way that is asked about, not the fights on it.
export const save = 'after-mission-6', as = { level: 10, coins: 100 };
const GOAL = 'the-whole-road';
/** the districts he should come through, in order, by the names the map says */ const DOWN = ['The Well', 'Coffin Row', 'Temple Street', 'Riverside', 'The Foundry', 'Black Streets'], UP = ['The Foundry', 'Riverside', 'Temple Street', 'Coffin Row', 'The Well', 'Dragon Gate Square'];
/** the two travel stops */ const GOALS = { down: { x: -52.03, y: 18.05, z: 120.07 }, up: { x: 1.2, y: 250.05, z: 87.6 } };
/** s without a metre's headway: then he is stuck */ const STUCK = 25;
/** he looks along the arrow; where he is, how far it still is by the arrow's own count, and what the map says */
const look = (w, goal) => w.p.evaluate(([id, at]) => {
  const { game, mmo } = window.one, { hero, cam, fight: { fighter } } = game; fighter.hp = fighter.maxHp;
  mmo.log(id, [{ id, name: 'The whole road', kind: 'side', state: 'running', lines: [{ text: 'Go there on foot' }], at }]); mmo.followed = id;
  const r = mmo.roads.find(({ goal: g }) => g.x === at.x && g.y === at.y && g.z === at.z), { x, y, z } = hero.pos; if (r) cam.yaw = Math.atan2(x - r.at.x, z - r.at.z);
  return { x, y, z, st: hero.st, dead: hero.dead, left: r?.long ?? null, next: r ? [r.at.x, r.at.y, r.at.z].map((v) => +v.toFixed(1)) : null, area: mmo.area?.name ?? null };
}, [GOAL, goal]);
const said = (v) => `${v.x.toFixed(1)}, ${v.y.toFixed(1)}, ${v.z.toFixed(1)} ${v.st}, ${v.area}, ${v.left?.toFixed(0)} m left, the arrow at ${v.next}`;
/** on until the map says `name`, or till he stands at the goal */
const until = async (w, goal, name, seen) => {
  let v = await look(w, goal), at = v, still = 0, hops = 0, fell = 0, high = v.y, t = 0; const STEP = 50; await w.p.keyboard.down('KeyW');
  for (;; t += STEP / 1000) {
    await w.wait(STEP); v = await look(w, goal); if (v.area && seen.at(-1) !== v.area) { seen.push(v.area); w.say(`   the map says ${v.area}:`, said(v)); }
    high = v.st === 'move' ? v.y : Math.max(high, v.y); fell = Math.max(fell, high - v.y); if (v.dead) break;
    if (v.area === name || Math.hypot(v.x - goal.x, v.z - goal.z) < 1.5 && Math.abs(v.y - goal.y) < 1.5) break;
    if (Math.hypot(v.x - at.x, v.y - at.y, v.z - at.z) > 1) { at = v; still = 0; } else still += STEP / 1000;
    if (still > 3 && Math.round(still * 20) % 60 === 0) { hops++; w.say('   he hangs, and leaps:', said(v)); await w.key('Space', 80); } if (still > STUCK || hops > 12) break;
  }
  await w.p.keyboard.up('KeyW'); if (hops > 12 || still > STUCK) lost = true; return w.check(`by the arrow to ${name}`, !v.dead && still <= STUCK && hops <= 12 && fell < 6, `${t.toFixed(0)} s, ${hops} leaps where he hung, deepest fall ${fell.toFixed(1)} m; ${said(v)}`);
};
/** he hung for good: there is no use in going on that way */ let lost = false; const seen = [];
export default [
  ['square', 90, async (w) => { if (!(await w.arrives('dragon-gate/stop'))) return; await w.wait(1500); await look(w, GOALS.down); await w.wait(1500); const v = await look(w, GOALS.down); w.check('the arrow knows a way on foot', v.left > 300, said(v)); }],
  ...DOWN.map((name) => [name, 290, (w) => (lost ? w.say('   (he hung before)') : until(w, GOALS.down, name, seen))]),
  ['street', 120, async (w) => { const v = await look(w, GOALS.down); w.check('he stands in the Black Streets', v.area === 'Black Streets', said(v)); }],
  // (up again he begins at the bottom, wherever the way down has ended)
  ['bottom', 60, async (w) => { lost = false; const { x, y, z } = GOALS.down; await w.put([x, y, z], 0, 2000); }],
  ...UP.map((name) => [`back ${name}`, 290, (w) => (lost ? w.say('   (he hung before)') : until(w, GOALS.up, name, seen))]),
];
