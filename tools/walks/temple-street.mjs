// Temple Street, for somebody of level 8 after mission 6: he comes by the travel stop, beats the grave robbers and is paid, has tea, beats
// the coffin thieves and the patrol, walks on his own feet from the
// hollow over the ledge to the shutters at its end, looks out at the viewpoint, opens all six finds, gets up on the loft with a leap at the wall,
// and leaps at the rail in three places. On the ledge the page is closed and opened again.
export const save = 'after-mission-6', as = { level: 8, coins: 200 };

/** the street's own metres (src/districts/temple-street/where.ts): q across, + is to the gorge; s along, + is to the south. `turn`: 0 south, 90 the gorge, 180 north */
const T = (-31.34 * Math.PI) / 180, C = Math.cos(T), S = Math.sin(T), at = (q, s, y = 0.1) => [-119 + q * C + s * S, 110 + y, -q * S + s * C], face = (turn) => T + (turn * Math.PI) / 180;
const own = (v) => ({ q: (v.x + 119) * C - v.z * S, s: (v.x + 119) * S + v.z * C, y: v.y - 110 }), say = (v) => { const { q, s, y } = own(v); return `q ${q.toFixed(1)}, s ${s.toFixed(1)}, ${y.toFixed(2)} m up`; };
/** on foot, by the keys, from one place to the next */
const goes = async (w, way) => { for (const [q, s] of way) { const [x, , z] = at(q, s); await w.e.walk(x, z, 0.8, 14); const v = await w.is(); if (!w.check(`on foot to q ${q}, s ${s}`, Math.hypot(v.x - x, v.z - z) < 1.3 && v.hp > 0, say(v))) return false; } return true; };

/** away from everybody, until he has got his health back (as a player waits, or eats) */
const rests = async (w) => { await w.put(at(-2, 9), face(180), 1000); const v = await w.until((q) => q.hp >= 250, 45); w.say('   he has rested:', w.text(v)); };
/** who stands there of a gang, each with his place in the street and how he is; and who fell, and of what */
const tells = async (w, den, when) => {
  const all = await w.p.evaluate((den) => {
    const f = window.one.game.fight, log = (window.fallen ??= []); if (!window.hears) { window.hears = true; f.on((e) => { if (e.type === 'kill') { const { foe } = e, p = foe.pos, n = f.nav, h = f.hero.pos, near = (r) => { const q = n.nearest(p, r); return q ? Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z).toFixed(1) : 'none'; }; log.push([foe.den, foe.place, e.cause, 'at', p.x.toFixed(1), p.y.toFixed(1), p.z.toFixed(1), 'state', foe.st, 'time', f.time.toFixed(2), 'map within 4:', near(4), 'within 20:', near(20), 'cells', (n.loaded ?? []).join('|'), 'ready', f.ready(p), 'he', h.x.toFixed(0), h.y.toFixed(0), h.z.toFixed(0)].join(' ')); } }); }
    return { men: f.dens.of(den).map((m) => ({ x: m.pos.x, y: m.pos.y, z: m.pos.z, is: [m.kind.id ?? m.kind.name ?? '', 'hp', m.hp, m.alive ? '' : 'dead', m.yielded ? 'yielded' : '', m.awake ? 'awake' : ''].join(' ') })), log };
  }, den);
  w.say(`   ${when}: ${all.men.length} there`, ...all.men.map((m) => `[${m.is}, ${say(m)}]`), 'fallen:', all.log.join('; ') || 'nobody');
};
export default [
  ['arrive', 150, async (w) => { await w.open(); await tells(w, 'temple-street.robbers', 'before he leaves'); await w.arrives('temple-street/stop'); for (let i = 0; i < 3; i++) { await tells(w, 'temple-street.robbers', 'at the stop'); await w.wait(700); } }],
  ['trade', 25, (w) => w.counter(at(-2.85, 6.5), face(-90), 'gold beater\'s')],
  ['gang', 120, async (w) => { const den = 'temple-street.robbers'; await tells(w, den, 'from the trader'); await w.put(at(-3, 25.4), face(0), 300); for (let i = 0; i < 4; i++) { await tells(w, den, `after ${i} s`); await w.wait(1000); } await w.gang(den, at(-3, 25.4), face(0), { men: 3 }); /* (while they lie there: nobody opens it with one of them after him) */ await w.find(at(-8.9, 31.2), face(-90), 'satchel behind the burner'); }],
  ['tea', 25, (w) => w.counter(at(-6.05, 3.4), face(0), 'tea table')],
  ['thieves', 170, async (w) => { await rests(w); await w.gang('temple-street.coffins', at(-2.6, 42.6), face(0), { men: 3, pays: false }); }],
  ['patrol', 170, async (w) => { await rests(w); await w.put(at(2, -4), face(180)); await goes(w, [[2.8, -8]]); await w.gang('temple-street.papers', at(2.6, -8.4), face(180), { men: 3, pays: false }); await w.find(at(-2, -12.4), face(-90), 'satchel by the bamboo'); }],
  ['ledge', 90, async (w) => {
    await w.put(at(-2.6, 7), face(180)); await goes(w, [[-3.6, 3], [2.8, -1.5], [3, -9], [2.4, -14], [2.4, -27.6]]);
    // (nobody comes through the shutter)
    await w.p.keyboard.down('KeyW'); await w.wait(1500); await w.p.keyboard.up('KeyW'); const v = await w.is(); w.check('the way to the wall stair is open', own(v).s < -32, say(v)); await goes(w, [[2.4, -21.5], [2.2, -17], [-3.3, -17]]);
    // (where he is goes into the save once a second)
    await w.wait(1600); await w.again('in the arcade');
  }],
  ['view', 40, async (w) => {
    const v0 = await w.is(); await w.put(at(5, -20), face(90), 1200); let v = await w.until((q) => q.use, 5); if (!w.check('there is something to do at the viewpoint', !!v.use, w.text(v))) return;
    await w.key('KeyE'); await w.wait(2500); w.say('   it says:', await w.words(400)); await w.wait(9000); v = await w.is(); w.check('he has looked out, and it counts', v.xp > v0.xp || v.level > v0.level, `xp ${v0.xp} to ${v.xp}`);
  }],
  ['finds', 110, async (w) => {
    for (const [q, s, turn, what] of [[-9.3, 12.9, -90, 'box in the ash'], [-7.3, 10.9, 180, 'parcels behind the gifts'], [-7.2, 44.4, -90, 'case between the shops']]) await w.find(at(q, s), face(turn), what);
  }],
  ['loft', 60, async (w) => {
    const up = async (from, run) => { await w.put(at(from, -12), face(-90), 700); await w.p.keyboard.down('KeyW'); await w.wait(run); await w.p.keyboard.down('Space'); await w.wait(400); await w.p.keyboard.up('Space'); await w.wait(1100); await w.p.keyboard.up('KeyW'); await w.wait(900); return w.is(); };
    let v = await up(-3.4, 60); w.say('   from close by:', say(v)); v = await up(1.4, 350); if (!w.check('a leap at the wall takes him up', own(v).y > 4.9 && own(v).q < -4.4, say(v))) return;
    const was = v; const [x, , z] = at(-6.6, -11.9); await w.e.walk(x, z, 0.5, 5); v = await w.until((q) => q.use, 4); if (!w.check('the chest up there can be opened', !!v.use, w.text(v))) return; await w.key('KeyE'); v = await w.until((q) => q.xp > was.xp || q.level > was.level, 6); w.check('it gives something', v.xp > was.xp || v.level > was.level, `xp ${was.xp} to ${v.xp}`);
    await w.wait(900); { const [vx, , vz] = at(-5.1, -11.7); await w.e.walk(vx, vz, 0.35, 5); } v = await w.until((q) => /Look/.test(q.use ?? ''), 4); if (w.check('and something is to be seen from its edge', /Look/.test(v.use ?? ''), w.text(v))) { await w.key('KeyE'); await w.wait(7000); v = await w.is(); w.check('he stands there again after it', v.st === 'move' && own(v).y > 4.7, say(v)); }
    await goes(w, [[1, -11.4]]); v = await w.is(); w.check('and he is down again', own(v).y < 0.4 && v.hp > 0, say(v));
  }],
  ['leaps', 75, async (w) => { for (const [what, q, s] of [['the rail of the court', 3.6, -1.5], ['the rail of the shelf', 3, -13], ['the rail at its end', 2, -27.4], ['the rail of the hollow', 2.4, 21.5]]) await w.leaps(what, at(q, s), face(90), 109); /* (two places where a count without the street's own rule for its rail found a way down) */ await w.leaps('the rail by the first column, askew', [-116, 110.1, 4.5], Math.PI / 2, 109); await w.leaps('the rail behind the fans, askew', [-106.5, 110.1, -12], Math.PI / 2, 109); }],
];
