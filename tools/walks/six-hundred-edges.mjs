import { mission } from '../zone/mission-kit.mjs';
// The heights of Six Hundred and Eleven (mission 7) by real keys: at every edge it opens he runs with the sprint and leaps, without the umbrella. He may miss, but not die of it, and he is
// back where he can go on. The terrace's rail beside the plank, the plank's sides, the four sides of the lift's roof, the hoist, and the two roofs on the way down.
const HANDS = 'tests/one/m7-keys.ts', PLANK = [169.75, 192.05, 59.7], R = Math.PI, ROOFS = [[224.5, 351.6, 21.5], [193.5, 292.15, 1]];
const M = mission({ id: 'm7', hands: HANDS, begins: { rail: ['faces', 'faces', PLANK], lift: ['forty', 'guards', PLANK], hoist: ['glide', 'glide', PLANK], roofs: ['glide', 'glide', PLANK] } });
// (each part always begins from its own save: one that held leaves him in another beat)
export const save = 'night-market', url = M.page, brings = [HANDS];
const spot = (w, ...of) => w.p.evaluate(async ([at, q]) => (await import(at)).spot(...q), [w.brings[HANDS], of]);
const looks = (w) => w.p.evaluate(() => { const { hero, fight } = window.one.game, { x, y, z } = hero.pos; return { x, y, z, st: hero.st, ground: hero.grounded, dead: hero.dead || fight.fighter.down, hp: fight.fighter.hp, beat: window.one.visit.file.mine.live.get('beat')?.at.m7 }; });
/** he runs that way with the sprint, leaps, and is watched for `secs` */
const leaps = async (w, name, from, yaw, run = 350, secs = 9) => {
  if (from) { await w.p.evaluate(({ at, yaw: y }) => { window.one.game.put({ at, facing: y + Math.PI }); }, { at: from, yaw }); await w.wait(500); } await w.p.evaluate((y) => { window.one.game.cam.yaw = y; }, yaw);
  const a = await looks(w); let low = a.y, died = '', hung = false; await w.p.keyboard.down('ShiftLeft'); await w.p.keyboard.down('KeyW'); await w.wait(run); await w.p.keyboard.press('Space', { delay: 60 }); await w.wait(700); await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft');
  let q = a; for (const from = Date.now(); Date.now() - from < secs * 1000 || (!q.ground && Date.now() - from < (secs + 14) * 1000);) { await w.wait(100); q = await looks(w); low = Math.min(low, q.y); if (q.dead) died ||= `dead at ${q.y.toFixed(1)}`; if (q.st === 'hang') { /* (he has caught an edge: up he goes) */ hung = true; await w.key('Space'); await w.wait(900); } } w.check(`${name}: he does not die, and stands again`, !died && q.ground && q.beat === a.beat, `from ${[a.x, a.y, a.z].map((v) => v.toFixed(1))}, lowest ${low.toFixed(1)}, now ${[q.x, q.y, q.z].map((v) => v.toFixed(1))}, health ${Math.round(q.hp)}, ${q.beat}, ${q.st}${q.ground ? '' : ' in the air'}, ${died || 'never dead'}${hung ? ', hung on an edge' : ''}`); return q;
};
export default M.parts([
  M.opens(),
  ['the rail and the plank', 420, async (w) => {
    if (!(await M.from(w, 'rail'))) return; /* (whoever gets on to the lift by it is brought back to the lift from then on, and whoever is far below has left it: so the beat begins again) */ const anew = async () => Math.abs((await looks(w)).y - 192) < 1.5 || M.from(w, 'rail'); for (const x of [11.4, 12.4, 14.4, 15.6, 17.5, 19.6]) { if (!(await anew())) return; const s = await spot(w, 'heap', x, 0.05, 16.5, 0); await leaps(w, `over the rail at ${x}`, s.at, s.yaw, 250, 7); }
    for (const [name, turn] of [['left', -R / 2], ['right', R / 2], ['its end, slantwise', -R / 4], ['its end, the other way', R / 4]]) { if (!(await anew())) return; const s = await spot(w, 'heap', 13.3, 1.35, 19.9, turn); await leaps(w, `off the plank, ${name}`, s.at, s.yaw, 120, 7); }
  }],
  ['the lift', 260, async (w) => { if (!(await M.from(w, 'lift'))) return; for (const [name, turn] of [['the gorge', 0], ['the rails', R / 2], ['the wall', R], ['the open side', -R / 2], ['a corner', R / 4], ['another corner', -3 * R / 4]]) { await w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; }); const s = await spot(w, 'lift', 0, 0, 0, turn), at = await w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x, y, z }; }); w.say(`   he stands at ${at.y.toFixed(1)}`); await leaps(w, `off the lift to ${name}`, null, s.yaw, 700, 5); } }],
  ['the hoist', 240, async (w) => { if (!(await M.from(w, 'hoist'))) return; for (const [name, turn] of [['its open side', R], ['its left', -R / 2], ['its right', R / 2], ['a corner', -3 * R / 4]]) { const s = await spot(w, 'lift', 9.5, 204.05, -9, turn); await leaps(w, `off the hoist, ${name}`, s.at, s.yaw, 250, 14); } }],
  ['the roofs', 380, async (w) => { if (!(await M.from(w, 'roofs'))) return; for (const [i, [x, y, z]] of ROOFS.entries()) for (const yaw of [0, R / 2, R, -R / 2]) await leaps(w, `off roof ${i + 1} at ${(yaw / R).toFixed(1)}`, { x, y, z }, yaw, 2200, 14); }],
]);
