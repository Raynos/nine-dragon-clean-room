// The Drains, the first dungeon, by keys and in one go, for somebody of level 12: along Black Streets past the open hatch, down its stair, both bands of the main drain, across its broken walkway,
// round the cistern and its crew, down the overflow between two waters, the Sluice Master in his hall, his gate, his chest, the short way back and up into the street. Nothing is loaded on the way.
export const save = 'after-mission-6', as = { level: 12, coins: 100 }, opens = ['the-drains'], size = { width: 1280, height: 720 };
// (the dungeon's own metres: src/dungeons/drains/where.ts; where they lie in the city: src/districts/the-drains/where.ts)
const ZERO = [-45.946, 10, 153.5929], TURN = 1.182635, S = Math.sin(TURN), C = Math.cos(TURN), city = (x, y, z) => [ZERO[0] + C * x + S * z, ZERO[1] + y, ZERO[2] - S * x + C * z];
const own = (q) => { const x = q.x - ZERO[0], z = q.z - ZERO[2]; return { x: +(C * x - S * z).toFixed(2), y: +(q.y - ZERO[1]).toFixed(2), z: +(S * x + C * z).toFixed(2) }; };
const here = async (w) => own(await w.p.evaluate(() => { const { x, y, z } = window.one.game.hero.pos; return { x, y, z }; })), now = async (w) => { const q = await here(w); return city(q.x, q.y + 0.02, q.z); };
const heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
/** on foot from each to the next: [x, z, y] */
async function goes(w, what, way, quiet = false) {
  for (const [x, z, y] of way) { const [a, , b] = city(x, 0, z); await w.e.walk(a, b, .7, 12, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > 1.6 || Math.abs(q.y - y) > /* (on the steep stair half a metre short is half a metre high) */ (y > 0.5 && y < 7.5 ? 1.5 : .7)) { if (!quiet) w.check(what, false, `on the way to ${x}, ${z}, ${y}: ${JSON.stringify(q)}`); else w.say('   not yet:', what, JSON.stringify(q)); return false; } }
  if (!quiet) w.check(what, true, JSON.stringify(await here(w))); return true;
}
/** (healed before each gang, as somebody is who eats first) */
const beats = async (w, den, men) => { await heals(w); return w.gang(den, await now(w), TURN, { men, pays: false }); };
/** the contract of that gang has paid by itself, once its men lie there */
const pays = async (w, id) => { const paid = () => w.p.evaluate((job) => job in (window.one?.visit?.file?.hero?.live?.get('jobs')?.paid ?? {}), id); let yes = await paid(); for (let i = 0; i < 24 && !yes; i++) { await w.wait(250); yes = await paid(); } return w.check(`the contract ${id} is paid`, yes, JSON.stringify(await w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.on ?? null))); };
const STAIR = [[0, -14.7, 8], [0, -13.9, 8], [0, -9.4, 4], [0, -4, 0]], FLOW = [[21.7, 57.6, -.6], [21.7, 51.6, -.6], [19.2, 51.5, 0]], FLOW_2 = [[21.7, 50.4, -.6], [21.7, 44.4, -.6], [19.2, 43.1, 0]], FLOW_3 = [[21.7, 42, -.6], [21.7, 37, 0], [21.7, 32.6, .2]];
/** the way in legs: [name, where it begins, what is played]. All in one go first; if one doesn't hold, those after it are played each by itself, so that one run shows every fault */
const LEGS = [
  ['down', [0, 8.05, -14.7], async (w) => (await goes(w, 'past the hatch along the street, and back to it', [[2.4, -14.7, 8], [-2.6, -14.7, 8], [0, -14.7, 8]])) && await goes(w, 'down the stair', STAIR.slice(1))],
  ['drain', [0, .05, -2], async (w) => (await goes(w, 'into the main drain', [[3.6, 0, 0], [3.6, 6, 0]])) && (await beats(w, 'drains.front', 3)) && (await pays(w, 'drains.front')) && (await goes(w, 'on along the east walkway', [[0, 20, -.6], [3.6, 21.5, 0]])) && (await beats(w, 'drains.middle', 3)) && await pays(w, 'drains.middle')],
  ['sluice', [3.6, .05, 21.5], async (w) => await goes(w, 'to the sluice and through its door', [[0, 23, -.6], [-3.6, 24, 0], [-3.6, 38, 0], [0, 39, 0], [3.5, 40, 0], [3.5, 43, 0], [3.5, 46.6, 0]])],
  ['cistern', [3.5, .05, 46.6], async (w) => (await beats(w, 'drains.pool', 4)) && await goes(w, 'round the cistern', [[14.4, 47, 0], [14.4, 58.5, 0], [17.4, 58.5, 0]])],
  // (from niche to niche between two waters: whoever comes too late is washed down, and tries again)
  ['flow', [17.4, .05, 58.5], async (w) => {
    for (const [what, way] of [['from the cistern to the first niche', FLOW], ['to the third niche', FLOW_2], ['over the sill, up to his hall', FLOW_3]]) {
      let there = false; for (let i = 0; i < 4 && !there; i++) { if (i) await w.wait(2500); there = await goes(w, what, way, true); } if (!w.check(`${what}, between two waters`, there, JSON.stringify(await here(w)))) return false;
    } return true;
  }],
  // (whoever loses to him finds him there again, whole, and his gates shut)
  ['lost', [21.7, .25, 32.6], async (w) => {
    const master = () => w.p.evaluate(() => { const { fight } = window.one.game, m = fight.foes.find((f) => f.den === 'drains.chief' && f.alive && !f.yielded), f = fight.fighter; return { hp: m ? Math.round(m.hp) : 0, most: m ? Math.round(m.maxHp) : 0, his: Math.round(f.hp), lies: !f.alive || !!f.down }; });
    const a = city(HALL_GATE[0] + 1.2, 1.2, HALL_GATE[1]), b = city(HALL_GATE[0] - 1.2, 1.2, HALL_GATE[1]), shut = () => w.p.evaluate(([p, q]) => { const d = p.map((v, i) => q[i] - v), l = Math.hypot(...d); return !!window.one.game.fight.phys.cast(...p, ...d.map((v) => v / l), l); }, [a, b]);
    if (!w.check('the Sluice Master stands in his hall', !!(await w.until((q) => q.men, 20, 'drains.chief')).men, JSON.stringify(await master()))) return false; w.check('his gate is shut', await shut());
    await goes(w, 'up to him', [[21.7, 24, -.6]], true); let fell = false; for (let i = 0; i < 150 && !fell; i++) { await w.p.evaluate(() => { const f = window.one.game.fight.fighter; if (f.alive && !f.down) f.hp = Math.min(f.hp, 3); }); await w.wait(200); fell = (await master()).lies; } if (!w.check('he loses to him', fell, JSON.stringify(await master()))) return false;
    await w.until(async () => !(await master()).lies, 40); await w.wait(3000); w.say('   he comes to at', JSON.stringify(await here(w)), JSON.stringify(await master())); await w.put(city(21.7, .25, 32.6), TURN + Math.PI, 1500);
    await w.until((q) => q.men, 20, 'drains.chief'); const v = await master(); return w.check('the Master is there again, whole', v.hp > 0 && v.hp === v.most, JSON.stringify(v)) & w.check('and his gate is still shut', await shut()) ? true : false;
  }],
  ['chief', [21.7, .25, 32.6], async (w) => { if (!(await beats(w, 'drains.chief', 1)) || !(await pays(w, 'drains.sluice'))) return false; w.say('   it says:', await w.words()); await w.wait(5000); return goes(w, 'through his gate', [[23, 16, -.6], [15.6, 14.4, -.6], [13, 12.1, .2], [10.4, 12.1, 0], [8.5, 12, 0]]); }],
  ['out', [8.5, .05, 12], async (w) => { if (!(await goes(w, 'to the chest', [[8.6, 13.4, 0]]))) return false; await w.find(await now(w), TURN, "crew's chest"); return (await goes(w, 'by the short way to the foot of the stair', [[8.5, 11, 0], [8.5, 0, 0], [6.5, -1.4, 0], [3, -1.4, 0], [0, -3.5, 0]])) && goes(w, 'and up into the street', [[0, -9.4, 4], [0, -13.9, 8], [0, -14.7, 8]]); }],
];
let held = 0; const HALL_GATE = [11.75, 12.1];
export default [
  ['run', 560, async (w) => {
    if (!(await w.arrives('black-streets/stop'))) return; await w.put(city(...LEGS[0][1]), w.NORTH, 2500); /* (two contracts done elsewhere: the first one down here has to be the first gang's all the same) */ await w.p.evaluate(() => { window.same = window.one.game; const j = window.one.visit.file.hero.live.get('jobs'); if (j) j.done = 2; });
    for (const [name, , plays] of LEGS) { w.say(`-- ${name}`); if (!(await plays(w))) return; held++; } w.check('without a load', await w.p.evaluate(() => window.same === window.one.game));
  }],
  ...LEGS.slice(1).map(([name, at, plays], i) => [name, 260, async (w) => { if (i + 1 <= held) { w.say('   held in the run'); return; } await w.arrives('black-streets/stop'); await w.put(city(...at), TURN, 2500); await plays(w); }]),
  ['find', 160, async (w) => { await w.arrives('black-streets/stop'); const at = city(7.2, -.25, 27.5); await w.put(at, TURN + Math.PI / 2, 2500); if ((await w.is('drains.middle')).men) await beats(w, 'drains.middle', 0); if ((await w.is('drains.front')).men) await beats(w, 'drains.front', 0); await w.find(at, TURN + Math.PI / 2, 'thing in the side mouth'); }],
];
