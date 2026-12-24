// Over the white door, on foot and by keys: from the clinic's street up ten bays to the landing, on to the boards of the crown and round the tower to its last bay, and all the way down again.
// Then the climb over the houses on stilts, the bath house, both gangs, the counters, what is hidden, the view, and the page closed and opened again.
export const save = 'after-mission-6', as = { level: 15, coins: 600 }, opens = ['white-wards', 'ring-above'];
const R = Math.PI / 180, ID = 'ring-above', H = 1.48;
/** in a bay: x up the street, z from the fronts to the hollow, below 0 out over the city (src/districts/ring-above/where.ts) */
const at = (bay, x, z, up = 0) => { const a = (bay * 15 + 7.5) * R, r = 20.9 - z; return [Math.cos(a) * r - Math.sin(a) * x, 331.04 + (23 / 24) * (bay + 1) + (z < -5.6 ? H : 0) + up, -140 + Math.sin(a) * r + Math.cos(a) * x]; };
const face = (bay, turn) => (270 - bay * 15 - 7.5 + turn) * R, heals = (w) => w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
const to = async (w, what, [x, y, q], near = .8, high = 1) => { await w.e.walk(x, q, near, 14, { flat: true }); const v = await w.is(); return Math.hypot(v.x - x, v.z - q) < near + .7 && Math.abs(v.y - y) < high && v.hp > 0 || w.check(what, false, `meant ${x.toFixed(1)}, ${y.toFixed(1)}, ${q.toFixed(1)}; is ${w.text(v)}`); };
const go = async (w, what, from, till, z) => { const step = Math.sign(till - from); for (let bay = from; bay !== till + step; bay += step) { await heals(w); if (!await to(w, `${what}: bay ${bay}`, at(bay, -1, z))) return false; } return w.check(what, true, w.text(await w.is())); };
const says = async (w) => w.say('   the map says', await w.p.evaluate(() => window.one.mmo.area?.name ?? null));

export default [
  ['up', 200, async (w) => { if (!(await w.arrives('white-wards/travel'))) return; await w.put(at(11, -1.6, 2.6, .3), face(11, 90), 2500); await go(w, 'up the clinic\'s street, through the gate, past the bath house to the last bay', 12, 23, 2.6); await says(w); }],
  ['landing', 60, async (w) => { if (await to(w, 'on to the landing', at(24, 0, 2)) && await to(w, 'up its eight steps', at(24, 0, -7.4))) w.check('over the landing on to the boards', true, w.text(await w.is())); }],
  ['crown', 300, async (w) => { await w.put(at(24, 0, -8.6, .2), face(24, 90), 1500); await go(w, 'round the crown to its last bay', 25, 47, -9.7); await says(w); }],
  ['down', 320, async (w) => { await go(w, 'and round the crown again', 46, 24, -9.7); if (await to(w, 'down from the boards', at(24, 0, 1.5))) await go(w, 'down past the bath house to the clinic\'s street', 23, 11, 2.6); await says(w); }],
  // (a player who misses a box begins again too: three times, from the boards)
  ['climb', 90, async (w) => {
    const TOPS = [['first box', -.6, -7.4, 1.5], ['second box', -2, -7.4, 3], ['third box', -3.2, -7.4, 4.6], ['roof of the last house', -5, -7.6, 5.96]]; const roof = at(34, -5, -7.6, 5.96), up = (q) => Math.abs(q.y - roof[1]) < .4 && Math.hypot(q.x - roof[0], q.z - roof[2]) < 2; let v, what, fine = false;
    for (let round = 0; round < 3 && !fine; round++) {
      await w.put(at(34, -.6, -9.7), face(34, 0), 1200); fine = true;
      for (const [name, x, z, top] of TOPS) {
        const [px, py, pz] = at(34, x, z, top); what = name; await w.p.evaluate(([x, z]) => { const { hero, cam } = window.one.game, p = hero.pos; cam.yaw = Math.atan2(x - p.x, z - p.z) + Math.PI; }, [px, pz]);
        await w.p.keyboard.down('KeyW'); await w.key('Space', name === 'third box' ? 320 : 220); let was = Infinity;
        for (let q = 0; q < 24; q++) { v = await w.is(); const far = Math.hypot(v.x - px, v.z - pz); if (far < .45 || far > was + .05) break; was = far; await w.wait(33); } await w.p.keyboard.up('KeyW'); await w.wait(900); v = await w.is();
        /* (from the second box one good leap takes him on to the roof itself) */ if (up(v)) break;
        if (Math.abs(v.y - py) > .4 || Math.hypot(v.x - px, v.z - pz) > 2) { fine = false; w.say('   missed the', what, w.text(v)); break; }
      }
    }
    w.check('over the three boxes on to the roof of the last house', fine && up(v), w.text(v));
  }],
  ['roof', 40, (w) => w.find([...at(31, 1.6, -7.4)].map((v, i) => (i === 1 ? v - H + 11.65 : v)), face(31, 0), 'box on the houses')],
  ['bath', 40, (w) => w.find(at(16, 2.35, -1.5), face(16, -90), 'satchel by the pool')],
  ['sheets', 180, (w) => w.gang(`${ID}.sheets`, at(37, -.8, -9.6), face(37, -90))],
  ['boilers', 200, (w) => w.gang(`${ID}.boilers`, at(44, -.8, -9.6), face(44, -90))],
  ['noodles', 40, (w) => w.counter(at(35, -1.1, -8.6), face(35, 0), 'noodle counter')],
  ['trader', 40, (w) => w.counter(at(30, 1.25, -8.1), face(30, 0), 'trader')],
  ['others', 90, async (w) => { await w.find(at(45, .9, -6.4), face(45, 0), 'bag behind the boiler'); await w.find(at(39, -2.2, -6.6), face(39, 0), 'bundle under the linen'); await w.find(at(47, 1.6, -6.6), face(47, 0), 'suitcase in the last bay'); }],
  ['view', 45, async (w) => { const was = await w.is(); await w.put(at(36, -.6, -11.7), face(36, 180), 1000); let v = await w.until((q) => q.use, 4); if (!w.check('the view is offered', !!v.use, w.text(v))) return; await w.key('KeyE'); v = await w.until((q) => q.xp > was.xp || q.level > was.level, 25); w.check('the view is his', v.xp > was.xp || v.level > was.level, `xp ${was.xp} to ${v.xp}`); }],
  ['again', 200, async (w) => { await w.put(at(29, 0, -9.7, .1), face(29, 90), 2000); await w.again('under the houses'); await w.put(at(24, .4, 1.5, .1), face(24, 180), 2000); await w.again('on the landing'); }],
];
