// How hard a fight of the open city is for a person: by real keys, by what is drawn alone, with a hand that knows a sign after 0.38 s, is off by 0.1 s and misses one in three (HANDS.slow).
// It says how each fight went and asks only what has to hold: that each begins and ends. Whether he wins is chance: read several runs. He is to beat Tsang within three tries nine
// times in ten, and a patrol of his own level most times. (Counted without a picture: tests/foes/tsang.test.ts)
import { HANDS, eyes } from '../zone/by-keys.mjs';
export const save = 'after-mission-6', as = { level: 3, coins: 300 }, brings = ['tests/foes/ledger.ts', 'src/combat/balance.ts'];
const how = (r) => `${r.won ? 'won' : r.down ? 'down' : 'neither'} in ${r.secs} s, lowest ${r.low} of ${r.max}, ${r.blows} blows, ${r.answers} answers, ${r.missed} missed ${JSON.stringify(r.by)}`;
const beaten = (w, id) => w.p.evaluate((who) => window.one.visit.won.heads.includes(who), id);
/** whatever is said is clicked on, until he may fight */
export const begins = async (w, name) => {
  const v = await w.until((q) => q.use?.includes(name), 15); if (!w.check(`${name} can be spoken to`, !!v.use?.includes(name), w.text(v))) return false; await w.key('KeyE');
  for (let i = 0; i < 40; i++) { await w.wait(700); if (await w.p.evaluate((who) => window.one.game.fight.foes.some((f) => f.name === who && f.awake), name)) return true; if (await w.p.evaluate(() => !!window.one.words?.talking)) await w.key('KeyE', 60); }
  return w.check('the fight begins', false, w.text(await w.is()));
};
/** he is of that level, with what one has by then. (In the public game nothing can be brought in: there he is what the walk's `as` made him, and only whole again) */
export const whole = (w, level) => !w.brings?.[brings[1]] ? w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; }) : w.p.evaluate(async ([at, to]) => { const { expectedTier } = await import(at), { game: { fight }, visit } = window.one; visit.earner.person.level = to; for (const g of Object.values(visit.gear.worn)) if (g) g.level = to; fight.fighter.grow(to, expectedTier(to)); }, [w.brings[brings[1]], level]);
/** up to three goes at the head of a district, each from his way in */
/** twice a second, for a go in which he hardly struck: how far she is, how far off his view, in the picture or not, what she and he are doing. `ends` gives it as lines of ten */
const watches = (p, who) => p.evaluate((who) => {
  const g = window.one.game, rows = [], t0 = performance.now(); const timer = setInterval(() => {
    const f = g.fight.foes.find((x) => x.name === who); if (!f) return; const h = g.hero.pos, cam = g.camera, v = new cam.position.constructor(f.pos.x, f.pos.y + 1.2, f.pos.z).project(cam), off = Math.atan2(h.x - f.pos.x, h.z - f.pos.z) - g.cam.yaw;
    rows.push([Math.round((performance.now() - t0) / 100) / 10, Math.hypot(h.x - f.pos.x, h.z - f.pos.z).toFixed(1), Math.atan2(Math.sin(off), Math.cos(off)).toFixed(1), Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1 ? 'in' : `OUT ${v.x.toFixed(1)} ${v.y.toFixed(1)}`, f.mind?.look?.stance ?? f.st, g.fight.fighter.state ?? '', `${h.x.toFixed(1)} ${h.z.toFixed(1)}`, Math.round(f.hp)].join(' '));
  }, 500); window.watched = () => { clearInterval(timer); const out = []; for (let i = 0; i < rows.length; i += 6) out.push(rows.slice(i, i + 6).join(' | ')); return out; };
}, who);
/** `more.place`: he stands in another part than the one that stop is in; `more.fights`: a hand that also does what is his own (a lamp, a window) */
export const bout = (name, id, stop, { place = stop.split('/')[0], fights = (_, e, secs) => e.fight(secs), ...more } = {}) => async (w) => {
  if (!await w.arrives(stop)) return; await w.wait(1500); const e = eyes(w.p, (...x) => w.say('  ', ...x), { ...HANDS.slow, ...more }), goes = [], way = `${place}/${id}-in`; let won = false;
  for (let i = 1; i <= 3 && !won; i++) {
    const m = await w.p.evaluate((at) => { const m = window.one.game.marks[at]; return m ? { at: [m.at.x, m.at.y, m.at.z], facing: m.facing } : null; }, way); if (!w.check(`there is a way in to ${name}`, !!m, way)) return; await w.put(m.at, m.facing, 2500); const at = await w.p.evaluate((q) => { const m = window.one.game.marks[q]?.at; return m ? [m.x, m.z] : null; }, `${place}/${id}`); /* (twelve seconds by the wall clock are nothing while a place is still coming in: he goes on until he is there) */ /* (and whoever stands in his place as he appears is set back to the way in: then once more) */ for (let k = 0; at && k < 6; k++) if ((await e.walk(...at, 2.3, 12)).d < 2.8 && (await w.until((q) => q.use?.includes(name), 5)).use?.includes(name)) break; if (!await begins(w, name)) return;
    if (w.brings?.[brings[0]]) await w.p.evaluate(async ([at, who]) => { window.book = (await import(at)).keeps(window.one.game, who); }, [w.brings[brings[0]], name]); await watches(w.p, name); const r = await fights(w, e, 170), seen = await w.p.evaluate(() => window.watched()), has = await w.p.evaluate((who) => { const f = window.one.game.fight.foes.find((x) => x.name === who); return f ? `${Math.round(f.hp)} of ${Math.round(f.maxHp)}, level ${f.level}` : 'none'; }, name);
    /* (nobody in sight is no win: his name has to be in the save) */ won = await beaten(w, id); goes.push(r); if (r.won && !won) { r.won = false; w.say(`   he is out of the fight and ${name} not beaten:`, w.text(await w.is()), await w.p.evaluate(() => JSON.stringify({ plays: window.one.playing?.hands, duel: !!window.one.playing?.duel, zone: window.one.mmo?.zone, foes: window.one.game.fight.foes.map((f) => `${f.name} ${f.st}`).slice(0, 6) }))); for (const l of seen.slice(-3)) w.say('      ', l); } w.say('   ', await w.p.evaluate(() => window.book?.text ?? '')); w.say(`   try ${i}, ${name} has ${has}:`, how(r)); if (r.blows < r.secs / 2) for (const l of seen) w.say('      ', l); await w.wait(5000);
  }
  w.check('every fight with him had an end', goes.every((r) => r.won || r.down || won), won ? `beaten at try ${goes.length}` : 'not beaten');
};
/** Five fights with a gang, he whole and of that level each time. It is beaten out of the way after each, and comes again at once */
const patrol = (den, level, near, stands) => async (w) => {
  await whole(w, level);
  const e = eyes(w.p, (...x) => w.say('  ', ...x), HANDS.slow), men = () => w.p.evaluate((id) => window.one.game.fight.dens.of(id).filter((f) => f.alive && !f.yielded).length, den); let won = 0, met = 0;
  // (to the far end of its beat, with his back to where it begins: nobody comes out while he looks. `stands`: for a gang without a beat, where, and which way he looks then)
  const spot = () => w.p.evaluate((id) => { const d = window.one.game.fight.dens.live.get(id)?.den; if (!d) return null; const { at } = d.foes[0], by = d.walks?.by ?? { x: 0, z: 6 }; return { at: [at.x + by.x, at.y + 0.1, at.z + by.z], away: Math.atan2(by.x, by.z) }; }, den), comes = async () => { const q = await spot(); /* (whoever was beaten gets up somewhere else, and then its district may not be in) */ if (!q) await w.put(near, 0, 1500); else if (stands) await w.put(...stands, 1500); else await w.put(q.at, q.away, 1500); return q; };
  /* (a gang is known only while its district is in) */ await w.put(near, 0, 1500); for (let k = 0; k < 40 && !(await spot()); k++) await w.wait(500); if (!w.check(`the city knows ${den}`, !!(await spot()))) return; await comes(); await w.wait(4000);
  for (let i = 1; i <= 5; i++) {
    await w.p.evaluate((id) => { const { fight } = window.one.game, f = fight.fighter; f.hp = f.maxHp; fight.dens.leaves(id, 0); }, den); await comes();
    for (let k = 1; k <= 30 && !(await men()); k++) { if (k % 10 === 0) await comes(); await w.wait(1000); }
    const n = await men(); if (!n) { w.say(`   fight ${i}: nobody is there`); continue; }
    // (they walk their beat and look ahead: he goes up to the nearest until one of them has seen him)
    const next = () => w.p.evaluate((id) => { const { fight, hero } = window.one.game, d = (f) => Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z), f = fight.dens.of(id).filter((x) => x.alive).sort((a, b) => d(a) - d(b))[0]; return f && { x: f.pos.x, z: f.pos.z, awake: f.awake, level: f.level }; }, den);
    let f = null; for (let k = 0; k < 20; k++) { f = await next(); if (!f || f.awake) break; await e.walk(f.x, f.z, 2.5, 2); }
    const r = await e.fight(90), left = await men(); if (r.blows) met++; if (!r.down && !left) won++; w.say(`   fight ${i}, ${n} men of level ${f?.level}, ${left} left:`, how(r)); await w.wait(6000);
  }
  w.check(`he has fought ${den} five times`, met === 5, `${won} of ${met} won`);
};
export default [
  ['opens', 60, async (w) => { await w.open(); }],
  ['tsang', 600, bout('Tsang', 'tsang', 'station-road/travel')],
  ['luk', 600, bout('Luk', 'luk', 'west-market/stop')],
  ['station', 500, patrol('station-road.patrol', 3, [194.4, 250.3, 46.7])],
  ['west', 500, patrol('west-market.patrol', 3, [-197.3, 250.3, 50.8])],
  ['red', 500, patrol('red-door.patrol', 2, [166.4, 192.2, 13.7])],
  ['coffin', 500, patrol('coffin-row.patrol', 8, [-84.3, 150.2, -101])],
  ['temple', 500, patrol('temple-street.papers', 8, [-111.3, 110.1, -8.7])],
  ['foundry', 500, patrol('foundry-rolls.patrol', 11, [-95, 65.2, 191.9])],
  ['bridge blades', 500, patrol('goodnight-bridge.blades', 20, [33, 337.85, -61], [[33, 337.85, -61], Math.PI / 2])],
  ['bridge crew', 500, patrol('goodnight-bridge.crew', 20, [-80, 337.85, -61], [[-80, 337.85, -61], Math.PI / 2])],
  ['bridge guards', 500, patrol('goodnight-bridge.guards', 20, [-69, 337.85, -61])],
  ['letter', 500, patrol('letter-walk.quiet', 16, [118, 250.2, 92.6], [[118, 250.2, 92.6], -Math.PI / 2])],
];
