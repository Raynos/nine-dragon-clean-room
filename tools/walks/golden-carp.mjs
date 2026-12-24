// The Golden Carp, the restaurant on four cables, by keys: from the village's topmost gallery along the cliff to its gate and back; through the hall and the great kitchen, down to the store, the
// lodging and the coal hoist, out by the east stair; up to the gaming floor, the counting room and the deck; a winch let go, and the house swings; out of the window into the net; the three gangs; the
// staff's food; Kwok, up to three goes at him with the slow hand of by-a-slow-hand.mjs; and the page opened again inside.
import { bout, whole } from './by-a-slow-hand.mjs';
export const save = 'after-mission-6', as = { level: 17, coins: 300 }, opens = ['hanging-village', 'golden-carp'], /* (the public game is played as it is) */ brings = process.argv.some((a) => a.startsWith('https:')) ? [] : ['tests/foes/ledger.ts', 'src/combat/balance.ts'];
const O = [-150, 372, -108], at = (x, y, z) => [O[0] + x, O[1] + y + .05, O[2] + z], UP = 6.9, ROOF = 11.9, DOWN = -5.6;
const here = (w) => w.p.evaluate(([a, b, c]) => { const { x, y, z } = window.one.game.hero.pos; return { x: +(x - a).toFixed(2), y: +(y - b).toFixed(2), z: +(z - c).toFixed(2) }; }, O);
/** in the house's own metres: [x, z, y] */
async function goes(w, what, way, near = .7) { for (const [x, z, y = 0] of way) { await w.e.walk(O[0] + x, O[2] + z, near, 24, { flat: true }); const q = await here(w); if (Math.hypot(q.x - x, q.z - z) > near + .8 || Math.abs(q.y - y) > .6) { w.check(what, false, `on the way to ${x}, ${z}, y ${y}: ${JSON.stringify(q)}`); return false; } } w.check(what, true, JSON.stringify(await here(w))); return true; }
const use = async (w, what, hold = 0) => { const v = await w.until((q) => q.use, 4); if (!w.check(what, !!v.use, w.text(v))) return false; if (hold) { await w.e.free(); await w.e.hold('KeyE', true); await w.wait(hold); await w.e.hold('KeyE', false); } else await w.key('KeyE'); await w.wait(900); return true; };
const gang = async (w, id, x, y, z) => { await whole(w, 17); await w.gang(`golden-carp.${id}`, at(x, y, z), w.NORTH, { men: /* (the gaming floor's runner fetches a friend: then there are five) */ id === 'gaming' ? 0 : 4, pays: false, most: 110 }); };
export default [
  ['way in', 200, async (w) => {
    await w.open(); // (set down by the script before any ground is there he falls, as nobody does who walks or travels: so once to fetch it, and again when it has come)
    const start = at(-24.4, -9.47, -47.9), under = ([x, y, z]) => w.p.evaluate(([a, b, c]) => { const { fight } = window.one.game, h = (fight.phys ?? fight.place.phys).cast(a, b + 1, c, 0, -1, 0, 3); return h ? +(b + 1 - h.t).toFixed(2) : null; }, [x, y, z]), from = Date.now();
    const comes = async (what, p) => { let y = null; while ((y = await under(p)) === null && Date.now() - from < 90_000) { await w.put(start, w.EAST, 500); } return w.check(what, y !== null, `${y}, after ${((Date.now() - from) / 1000).toFixed(0)} s by the wall clock`); };
    if (!await comes('the village\'s gallery is there', start) || !await comes('and the landing of the house beside it', at(-20.4, -9.47, -47.9))) return; await w.put(start, w.EAST, 1500);
    if (!await goes(w, 'from the village\'s gallery up along the cliff to the gate', [[-20, -47.9, -9.47], [-20, -46.6, -9.27], [-20, -33, 0], [-20, -10], [-20, 14], [-4, 15.6], [0, 15.6]])) return;
    await goes(w, 'and back to the village', [[-20, 15], [-20, -10], [-20, -33], [-20, -47.6, -9.47], [-24, -47.9, -9.47]]);
  }],
  ['below', 220, async (w) => {
    await w.put(at(0, 0, 16.6), w.NORTH, 2500);
    if (!await goes(w, 'in by the doors, past the pool, into the great kitchen and down its stair', [[0, 13], [0, 9.6], [2.8, 5.4], [2.8, -6], [1.9, -14.4], [1.9, -18], [3.6, -24.4], [6.8, -24.4], [7.2, -18], [9.7, -18], [9.7, -28.9, DOWN]])) return;
    if (!await goes(w, 'cold store, carp cellar, the lodging, the coal hoist', [[8.6, -28.9, DOWN], [3.4, -23, DOWN], [0, -21.5, DOWN], [-6.8, -21.4, DOWN], [-6.8, -17.4, DOWN], [-5.5, -16, DOWN], [-4, -13, DOWN], [-2.6, -5, DOWN], [-.1, -2, DOWN], [2, 3, DOWN]])) return;
    await goes(w, 'out by the east wall and up to the terrace', [[9.6, 6.9, DOWN], [12.6, 6.9, DOWN], [12.6, 17.4], [8, 14.6]]);
  }],
  // he stands still among them and loses; whoever comes back finds the same four there, whole (src/zone/grounds.ts: in a dungeon they are the way on)
  ['lost', 200, async (w) => {
    const men = () => w.p.evaluate(() => window.one.game.fight.dens.of('golden-carp.gaming').filter((f) => f.alive && !f.yielded).map((f) => `${f.name} ${Math.round(100 * f.hp / f.maxHp)}%`)), id = 'golden-carp.gaming';
    await w.put(at(0, UP, 1.6), w.NORTH, 1500); const there = await w.until((q) => q.men >= 4, 20, id); if (!w.check('four stand on the gaming floor', there.men === 4, w.text(there))) return;
    const down = await w.until((q) => q.hp <= 0, 100, id); if (!w.check('they beat him', down.hp <= 0, w.text(down))) return; const up = await w.until((q) => q.hp > 0, 60, id); await w.wait(4000); w.check('he gets up again at the gate', up.hp > 0 && Math.abs((await here(w)).y) < 1, `${JSON.stringify(await here(w))} ${w.text(await w.is(id))}`);
    await w.put(at(-9.4, UP, 10.4), w.NORTH, 1500); await w.until((q) => q.men >= 4, 20, id); const again = await men(); w.check('the same four are there again, whole', again.length === 4 && again.every((m) => / (9\d|100)%$/.test(m)), JSON.stringify(again));
  }],
  ['gaming', 260, async (w) => { await gang(w, 'gaming', -9.4, UP, 10.4); }],
  ['deck', 260, async (w) => { await gang(w, 'deck', -6, ROOF, -14); }],
  ['above', 240, async (w) => {
    await w.put(at(2.6, 0, 18), w.WEST, 2000);
    if (!await goes(w, 'up the front stair on to the gaming floor', [[.9, 18], [-9.9, 18, UP], [-9.5, 13.6, UP], [-9.5, 10.4, UP]])) return;
    if (!await goes(w, 'by the private rooms into the counting room', [[-5.8, 4.4, UP], [-2.4, -1.4, UP], [0, -7, UP], [0, -9.4, UP], [0, -17.4, UP], [6, -20, UP]])) return;
    if (!await goes(w, 'by the balcony up to the cable deck, and round it', [[8.9, -29, UP], [8.9, -32.6, UP], [5.6, -32.6, UP], [-3.6, -32.6, ROOF], [-3.6, -28, ROOF], [-6, -16, ROOF], [-6, 6, ROOF], [6, 9, ROOF], [7.4, -14, ROOF]])) return;
    await w.put(at(-7.6, ROOF, 8.4), w.WEST, 1200); { /* (what has to be held is offered as a prompt) */ const asks = () => w.p.evaluate(() => { const p = window.one.playing?.prompt; return p?.hold ? p.text : null; }); let is = null; for (let i = 0; i < 40 && !(is = await asks()); i++) await w.wait(200); if (!w.check('a cable can be let go', is === 'Let the cable go', `${is}, ${w.text(await w.is())}`)) return; await w.e.free(); await w.e.hold('KeyE', true); await w.wait(1900); await w.e.hold('KeyE', false); }
    let most = 0; for (let i = 0; i < 40; i++) { most = Math.max(most, Math.abs(await w.p.evaluate(() => { const c = window.one.game.camera, e = c.matrixWorld.elements; return Math.asin(Math.max(-1, Math.min(1, e[1]))); }))); await w.wait(120); } w.check('and the house swings', most > .015, `the picture leans ${most.toFixed(3)}`);
  }],
  ['window', 90, async (w) => {
    await w.put(at(9.2, UP, -23.5), w.EAST, 1500); const e = w.e; await e.free(); await w.p.evaluate(() => { window.one.game.cam.yaw = Math.PI / 2 + Math.PI; }); await e.hold('KeyW', true); await w.wait(350); await e.hold('Space', true); await w.wait(120); await e.hold('Space', false); await w.wait(1500); await e.hold('KeyW', false); await w.wait(1500);
    const q = await here(w), v = await w.is(); if (!w.check('out of the window into the net, unhurt', q.x > 11 && q.y > -.3 && q.y < 1.4 && v.hp > 0, `${JSON.stringify(q)} ${w.text(v)}`)) return;
    await goes(w, 'and round the back to the gate', [[12.6, -27.2, 1.3], [12.4, -32.7], [-12.6, -32.7], [-12.7, 10], [-12.7, 14.6]]);
  }],
  ['lodging', 260, async (w) => { await gang(w, 'lodging', .4, DOWN, -4); }],
  ['bowl', 120, async (w) => {
    await w.put(at(7.6, 0, -18), w.NORTH, 1500); await w.e.walk(O[0] + 7, O[2] - 20, .5, 10, { flat: true }); const v = await w.until((q) => q.use, 4); w.say('   at the pass:', w.text(v)); if (!w.check('the bowl is to be had, once the three gangs are paid', !!v.use, w.text(v))) return; await w.key('KeyE'); await w.wait(1500); await w.put(at(-2.6, DOWN, 6.4), w.WEST, 1500); await w.e.walk(O[0] - 4.3, O[2] + 7.1, .5, 10, { flat: true }); await use(w, 'the stoker takes it');
  }],
  ['kwok', 620, async (w) => { await whole(w, 17); await bout('Kwok', 'kwok', 'golden-carp/stop')(w); }],
  ['again', 90, async (w) => { await w.put(at(0, 0, 9.6), w.SOUTH, 2500); await w.again('in the dining hall'); }],
  /* every contract of the house has been paid by now */ ['paid', 30, async (w) => { const paid = Object.keys(await w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.paid ?? {})); for (const id of ['golden-carp.gaming', 'golden-carp.lodging', 'golden-carp.deck', 'golden-carp.supper']) w.check(`the contract ${id} is paid`, paid.includes(id)); }],
];
