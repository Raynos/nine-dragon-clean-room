// The rolling street, the Foundry's second piece, for somebody of level 11: he walks into it from the first by his own feet, meets the patrol that goes up and
// down, beats both gangs and is paid, opens two hidden things, jumps over the table, is burnt by the bar and thrown back, and walks out again. No picture is drawn.
export const save = 'after-mission-6', as = { level: 11, coins: 600 }, opens = ['foundry-rolls'];
import { well } from './foundry.mjs';

const THIEVES = 'foundry-rolls.thieves', PATROL = 'foundry-rolls.patrol';
const spot = (w, name) => w.p.evaluate((id) => { const m = window.one.game.marks[id]; return m && [[m.at.x, m.at.y, m.at.z], m.facing]; }, name);
const men = (w, den) => w.p.evaluate((id) => { const h = window.one.game.hero.pos; return window.one.game.fight.dens.of(id).filter((m) => m.alive && !m.yielded).map((m) => ({ name: m.name, awake: !!m.awake, x: m.pos.x, z: m.pos.z, far: Math.hypot(m.pos.x - h.x, m.pos.z - h.z) })); }, den);
const at = async (w) => w.p.evaluate(() => { const p = window.one.game.hero.pos; return [p.x, p.y, p.z]; });

export default [
  ['arrive', 150, async (w) => {
    if (!(await w.arrives('foundry/stop'))) return; await w.put([-75.4, 65.08, 157.6], -.5, 1500); await w.e.walk(-78.6, 165.3, 1, 9); await w.wait(800); const p = await at(w); w.check('he walks from the first piece into the second', Math.hypot(p[0] + 78.6, p[2] - 165.3) < 2, p.map((v) => v.toFixed(1)).join(', '));
    w.check('it is the same district to him', (await w.p.evaluate(() => window.one.mmo.area?.name)) === 'The Foundry');
  }],
  ['patrol', 170, async (w) => {
    /* (he stands where his own feet brought him: so they must have come though he walked in) */ await well(w); let one = []; const from = Date.now(); for (let i = 0; i < 80 && !one.length; i++) { await w.wait(500); one = await men(w, PATROL); } w.say('   its men came after', ((Date.now() - from) / 1000).toFixed(0), 's; the page says', await w.p.evaluate(() => JSON.stringify({ zone: window.one.mmo.zone, area: window.one.mmo.area?.name }))); if (!w.check('the patrol is there, 3 of them', one.length === 3, JSON.stringify(one))) return;
    let went = 0; for (let i = 0; i < 8 && went < 3; i++) { await w.wait(2000); const two = await men(w, PATROL); went = Math.hypot(two[0].x - one[0].x, two[0].z - one[0].z); }
    if (!w.check('and walks its round', went > 1.5, `${went.toFixed(1)} m`)) w.say('   why:', await w.p.evaluate((id) => { const { fight } = window.one.game, m = fight.dens.of(id)[0], r = m.round; return JSON.stringify({ st: m.st, awake: m.awake, r, floor: [m.pos, r?.to, r?.back].map((p) => p && !!fight.nav.nearest(p, 1.2)) }); }, PATROL));
    const [p] = await spot(w, 'foundry-rolls/lane'); await w.gang(PATROL, p, -.5, { men: 3, most: 110 });
  }],
  ['thieves', 150, async (w) => { await well(w); const [p] = await spot(w, 'foundry-rolls/rolls'); await w.gang(THIEVES, p, -.5, { men: 3, most: 90 }); }],
  ['finds', 40, async (w) => { for (const [n, what] of [[1, 'bundle behind the frames'], [2, 'iron chest behind the wheel']]) { const m = await spot(w, `foundry-rolls/find ${n}`); if (w.check(`${what}: its place is known`, !!m)) await w.find(m[0], m[1], what); } }],
  ['bar', 60, async (w) => {
    // on the table, in the way of the bar
    await well(w); const [p] = await spot(w, 'foundry-rolls/table'), hp = (await w.is()).hp; await w.put([p[0], p[1] + .75, p[2]], 0, 200); let v = await w.is(), low = v.hp; for (let i = 0; i < 60 && low >= hp; i++) { await w.wait(200); v = await w.is(); low = Math.min(low, v.hp); } w.say('   on the table', w.text(v)); w.check('the bar burns him once and does not kill', low < hp && low > hp * .6, `${hp} to ${low}`);
    /* (whoever is still landing isn't thrown at the first pass, but at the next) */ v = await w.until((q) => q.y < 65.4, 14); await w.wait(600); v = await w.is(); w.check('and he is thrown off it, and lives', v.y < 65.4 && v.hp > hp * .6, w.text(v));
  }],
  ['back', 60, async (w) => { await w.put([-79.6, 65.08, 166.6], Math.PI - .5, 800); await w.e.walk(-74, 154.5, 1, 9); await w.wait(600); const p = await at(w); w.check('he walks back into the first piece', p[2] < 157, p.map((v) => v.toFixed(1)).join(', ')); }],
  ['end', 60, async (w) => { const [p] = await spot(w, 'foundry-rolls/end'); await w.leaps('the south end', p, -.42, 64.4); const v = await w.is(); w.check('the street ends there for him', v.z < 217 && v.y > 64.5, w.text(v)); }],
  ['again', 110, async (w) => { await w.put([-79.6, 65.08, 166.6], -.5, 20000); await w.again('in the rolling street'); }],
];
