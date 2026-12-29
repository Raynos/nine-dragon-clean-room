// In the free city nothing unseen holds him, and no fall kills him: his umbrella opens by itself (src/move/climber.ts, `roams`). Here he sprints and leaps off high edges all over
// the city, lets go of every key, and has to come down alive, on his feet, able to walk, wherever that is. Then he flies by G and is set down by it again.
export const url = '?city=city&dev=1'; // This walk exercises G flight.
export const opens = ['coffin-stair', 'cliff-stair', 'last-stair', 'goodnight-bridge-east', 'goodnight-bridge-end'];
/** what, from where, and towards what he runs */
const LOW = [['the lookout\'s end, to the gorge', -8.9, 249.1, 76.4, -20, 60], ['the Long Line at 211', -118, 211, -11.3, -118, 6], ['the steel stair, to the north', -134.7, 213, -28.3, -138, -35], ['the landing at 203', -125.4, 203.33, -37.5, -118, -30], ['the street at 250, to the gorge', -125, 250, -34.5, -118, -28], ['Red Door\'s stair', 136.3, 186.4, 23, 150, 30]];
const HIGH = [['the wide landing at 306', -163.2, 306.3, -46.9, -156, -39], ['the head of the cliff stair', -163, 325.1, -46, -156, -38], ['the brink of the ledge', -174, 325.2, -61.5, -165, -57], ['Goodnight Bridge\'s square, to the south', 160, 337.75, -53.5, 160.5, -40], ['Goodnight Bridge\'s square, to the east', 173, 337.75, -60.2, 186, -60.6], ['the court at its end, to the east', 178, 330.5, -92, 184, -102]];
const TOP = [['the bridge under the last stair', -177, 360, -160.4, -170, -162.5], ['the landing at 393', -178.4, 393.8, -164.6, -171, -164.6], ['the fence on the rock, in the south', -192, 400, -159.8, -192, -152], ['the street at 450, to the gorge', -210.6, 450, -183, -202, -183], ['the street at 450, at its northern end', -211, 450, -186.8, -211, -194]];
/** over a drawn railing with a drop behind it: his freedom goes over those as well */ const RAILS = [['the lofts\' railing on the mill roofs, to the east', 144.2, 440.7, -196.2, 158, -196.5], ['the lofts\' railing on the mill roofs, to the south', 142.3, 440.7, -174.6, 142.6, -160]];
const is = (w) => w.p.evaluate(() => { const g = window.one.game, h = g.hero, f = g.fight.fighter; return { x: h.pos.x, y: h.pos.y, z: h.pos.z, st: h.st, down: h.grounded || h.st === 'swim' || h.st === 'hang', dead: !!h.dead || !!f.down, hp: Math.round(f.hp), most: Math.round(f.maxHp), roams: h.roams }; });
const at = (v) => `${v.x.toFixed(1)}, ${v.y.toFixed(1)}, ${v.z.toFixed(1)} ${v.st}`;
export const leaps = async (w, [what, x, y, z, tx, tz]) => {
  await w.put([x, y + .1, z], Math.atan2(tx - x, tz - z), 1500); await w.p.evaluate(() => { const f = window.one.game.fight.fighter; f.hp = f.maxHp; });
  const from = await is(w); if (!w.check(`${what}: he stands there and is free`, from.down && from.roams && Math.abs(from.y - y) < 2, at(from))) return;
  let dead = false, umbrella = false, v = from, last = from, jump = 0; const looks = async () => { v = await is(w); dead ||= v.dead; umbrella ||= v.st === 'glide'; jump = Math.max(jump, Math.hypot(v.x - last.x, v.y - last.y, v.z - last.z)); last = v; };
  await w.p.keyboard.down('KeyW'); await w.p.keyboard.down('ShiftLeft'); await w.wait(150); for (let i = 0; i < 16; i++) { if (i % 4 === 0 && i < 12) await w.key('Space', 60); await w.wait(90); await looks(); } await w.p.keyboard.up('KeyW'); await w.p.keyboard.up('ShiftLeft');
  let still = 0; const end = Date.now() + 60_000; while (Date.now() < end && still < 10) { await w.wait(100); await looks(); still = v.down ? still + 1 : 0; }
  // (nobody covers more than 12 m between two looks: whoever does was set back, which is what a death does)
  w.check(`${what}: he comes down alive`, still >= 10 && !dead && v.hp > 0 && jump < 12, `${(from.y - v.y).toFixed(1)} m down to ${at(v)}, ${v.hp} of ${v.most}${umbrella ? ', by the umbrella' : ''}${dead ? ', HE DIED' : ''}${jump >= 12 ? `, SET ${jump.toFixed(0)} m AWAY` : ''}`);
  if (v.st === 'swim' || v.st === 'hang') return; /* (at an edge he holds on: alive, and up or down as he likes) */ let far = 0; for (const key of ['KeyW', 'KeyS', 'KeyA', 'KeyD']) { const a = await is(w); await w.p.keyboard.down(key); await w.wait(700); await w.p.keyboard.up(key); const b = await is(w); far = Math.max(far, Math.hypot(b.x - a.x, b.z - a.z)); if (far > 1) break; } w.check(`${what}: and can walk there`, far > 1, `${far.toFixed(1)} m`);
};
const all = (name, rows) => [name, 90 * rows.length, async (w) => { for (const row of rows) await leaps(w, row); }];
export default [
  ['begins', 90, async (w) => { await w.arrives('the-well/stop'); }],
  all('low', LOW), all('high', HIGH), all('top', TOP), all('railings', RAILS),
  ['by G', 90, async (w) => {
    await w.put([-8.9, 249.1, 76.4], w.SOUTH, 1500); const a = await is(w); await w.key('KeyG'); await w.p.keyboard.down('Space'); await w.wait(2500); await w.p.keyboard.up('Space'); let v = await is(w); w.check('G and Space take him up', v.y > a.y + 15 && !v.down, `${at(a)} to ${at(v)}`);
    await w.key('KeyG'); const end = Date.now() + 40_000; while (!v.down && Date.now() < end) { await w.wait(200); v = await is(w); } w.check('G sets him down alive', v.down && !v.dead && v.hp > 0, `${at(v)}, ${v.hp} of ${v.most}`);
  }],
];
