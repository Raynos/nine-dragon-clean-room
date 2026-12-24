// The hidden climbs (`climb` on a district's card, src/zone/city/climb.ts) by keys: up from the street with his line, iron after iron, to the view and the prize at the end.
export const save = 'after-mission-6', as = { level: 9, coins: 100 }, opens = ['west-market', 'kitchen-line', 'hum-street', 'drowned-market', 'red-door', 'the-well', 'riverside', 'coffin-row', 'foundry', 'black-streets'];
/** West Market's: where he begins, each iron with the floor it brings him to and the way he looks at it, the view and the chest (card.ts and finds.ts there) */
const FROM = [-200.9, 250.2, 64.3], LODGING = { at: [-206.86, 62.67], floor: 259.6 }, SCALE = { at: [-205.28, 54.22], floor: 266.6 }, VIEW = [-206.63, 52.16], CHEST = [-208.88, 47], KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
/** Kitchen Line's: up to the ledge by the gate, on to the roof kitchens, under the railway to the southern row */
const LINE = { from: [-181, 250.2, -11.9], ledge: { at: [-175.8, -13.5], floor: 257 }, roofs: { at: [-174.6, -11.5], floor: 269.45 }, edge: [-171.5, -6.2], swing: { at: [-171.5, 2.6], floor: 269.45 }, view: [-165, 16], chest: [-171.5, 15.5] };
/** those of one iron each: where he begins, the iron, the floor up there, the view and what is to be opened */
const ONE = [
  { id: 'hum-street', what: 'the umbrella roof', from: [71.12, 215.1, -165.7], iron: [76.52, -166.4], floor: 221.72, view: [77.52, -166.1], chest: [79.22, -169.5] },
  { id: 'drowned-market', what: 'the roof across the hall', from: [103.5, 103.1, 160.09], iron: [100.5, 162.99], floor: 113.5, view: [100.76, 165.6], chest: [98.81, 167.42] },
  { id: 'red-door', what: 'the small house', from: [151.54, 192.1, 30.49], iron: [147.9, 26.3], floor: 197.9, view: [143.4, 26.7], chest: [145.46, 25.86], gang: 'red-door.tower' },
  { id: 'the-well', what: 'the terrace', from: [-7.6, 211.1, 39.7], iron: [-11.9, 40], floor: 216.41, view: [-11.4, 37.4], chest: [-12.4, 38.4] },
  { id: 'riverside', what: 'the end of the row', from: [-73.49, 64.1, -67.67], iron: [-72.66, -70.93], floor: 77, view: [-72.32, -77.40], chest: [-76.4, -76.4] },
  { id: 'coffin-row', what: "the last rack's roof", from: [-89.9, 158.15, -70], iron: [-91.48, -74.27], floor: 166.37, view: [-90.75, -76.55], chest: [-91.95, -76.7] },
  { id: 'foundry', what: 'the tin roof', from: [-52.4, 65.1, 134.6], iron: [-51.48, 130.85], floor: 73.6, view: [-53.4, 129.1], chest: [-49.6, 125.9] },
  { id: 'black-streets', what: 'to the nest', from: [-56.07, 18.1, 129.07], iron: [-53.8, 129.41], floor: 32, view: [-53.21, 131.26], chest: [-50.6, 129.9], /** and down again by a leap: to the gap, over the edge, and the floor there */ down: [[-51.9, 129.7], [-55.6, 129.15], 18] },
];
const looks = (w, x, z) => w.p.evaluate(([x, z]) => { const { hero, cam } = window.one.game; cam.yaw = Math.atan2(x - hero.pos.x, z - hero.pos.z) + Math.PI; }, [x, z]);
/** by keys to a place on the floor he stands on */
async function goes(w, [x, z], near = 0.5, secs = 8) {
  const held = new Set(); for (let t = 0; t < secs; t += 0.06) {
    const v = await w.is(); if (Math.hypot(x - v.x, z - v.z) < near) break; const yaw = await w.p.evaluate(() => { const e = window.one.game.camera.matrixWorld.elements; return Math.atan2(-e[8], -e[10]); });
    const a = Math.atan2(x - v.x, z - v.z) - yaw, f = Math.cos(a), r = -Math.sin(a), want = new Set([f > 0.38 && 'KeyW', f < -0.38 && 'KeyS', r > 0.38 && 'KeyD', r < -0.38 && 'KeyA'].filter(Boolean));
    for (const k of KEYS) if (want.has(k) !== held.has(k)) { if (want.has(k)) { held.add(k); await w.p.keyboard.down(k); } else { held.delete(k); await w.p.keyboard.up(k); } } await w.wait(60);
  }
  for (const k of held) await w.p.keyboard.up(k); await w.wait(300); return w.is();
}
/** his line to that iron: he turns to it, and presses once; and once more from a step nearer, if nothing took it */
async function line(w, what, { at, floor }) {
  let v = {}; for (let i = 0; i < 3; i++) { await looks(w, ...at); /* (a high one he looks up at, or his line doesn't find it) */ await w.p.evaluate((floor) => { const { hero, cam } = window.one.game, up = floor - hero.pos.y; if (up > 8) cam.pitch = Math.atan2(up, 6); }, floor); await w.wait(900); await w.key('KeyQ'); await w.wait(3000); v = await w.is(); if (Math.abs(v.y - floor) < 0.6) break; w.say('   not yet:', w.text(v)); const s = await w.is(); await goes(w, [s.x + (at[0] - s.x) * 0.2, s.z + (at[1] - s.z) * 0.2], 0.4, 2); }
  return w.check(`his line brings him ${what}`, Math.abs(v.y - floor) < 0.6, w.text(v));
}
export default [
  ['arrive', 150, async (w) => { await w.arrives('west-market/stop'); await w.put(FROM, w.WEST, 2500); w.say('   he stands on the road', w.text(await w.is())); }],
  ['up', 60, async (w) => { const was = await w.is(); if (!(await line(w, 'on to the tea lodging', LODGING))) return; await line(w, 'on to the scale house, the highest', SCALE); const v = await w.is(); w.check('and it cost him nothing', v.hp === was.hp, `${was.hp} to ${v.hp}`); }],
  ['view', 60, async (w) => {
    let v = await goes(w, VIEW, 0.6); w.say('   at the view', w.text(v));
    w.check('something is to be seen from here', !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(7000); w.say('   it says:', (await w.words(700)).slice(-300)); v = await w.is(); w.check('and he stands there again after it', v.st === 'move' && Math.abs(v.y - SCALE.floor) < 0.8, w.text(v)); }
  }],
  ['prize', 60, async (w) => { let v = await goes(w, CHEST, 0.9); w.check('the chest can be opened', /Open/.test(v.use ?? ''), w.text(v)); const was = v.coins; await w.key('KeyE'); await w.wait(1500); v = await w.is(); w.say('   it says:', (await w.words(700)).slice(-300)); w.check('it is open now', !/Open/.test(v.use ?? ''), `${was} to ${v.coins} coins; ${w.text(v)}`); }],
  ['kitchen line', 170, async (w) => {
    await w.arrives('kitchen-line/stop'); await w.put(LINE.from, w.EAST, 2500); const was = await w.is(); if (!(await line(w, 'on to the ledge by the gate', LINE.ledge)) || !(await line(w, 'on to the roof kitchens', LINE.roofs))) return;
    let v = await goes(w, LINE.edge, 0.6); await line(w, 'under the railway to the southern row', LINE.swing); v = await w.is(); w.check('he is over there, and it cost him nothing', v.z > 3 && v.hp === was.hp, `${w.text(v)}, ${was.hp} before`);
    v = await goes(w, LINE.chest, 0.9); w.check('there is something to open', /Open/.test(v.use ?? ''), w.text(v)); await w.key('KeyE'); await w.wait(1500); v = await w.is(); w.check('and it is open now', !/Open/.test(v.use ?? ''), w.text(v));
    v = await goes(w, LINE.view, 0.7, 12); w.check('something is to be seen from here', !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(7000); v = await w.is(); w.check('and he stands there again after it', v.st === 'move' && Math.abs(v.y - 269.45) < 0.8, w.text(v)); }
  }],
  ...ONE.map(one),
];
/** the part of a climb of one iron */
export function one({ id, stop = `${id}/stop`, what, from, iron, floor, view, chest, gang, rounds, down }) {
  return [id, gang ? 170 : 100, async (w) => {
    await w.arrives(stop); if (gang && !(await w.gang(gang, from, Math.atan2(iron[0] - from[0], iron[1] - from[2]), { pays: false }))) return; await w.put(from, Math.atan2(iron[0] - from[0], iron[1] - from[2]), 4000);
    // (the ring's patrol comes by under the Drowned Market's roof: whoever comes is beaten first, and then he goes back to where the cloth hangs)
    // (`rounds`: guards who walk by there. They see him in the end, and he waits for them, for nobody looks out or opens a chest while somebody is after him)
    if (rounds) await w.until((q) => q.after, rounds);
    for (let i = 0; i < 4 && ((await w.e.see())?.men.length || (await w.is()).after); i++) { const r = await w.e.fight(90); w.say('   a fight first', JSON.stringify({ won: r.won, down: r.down, secs: r.secs, low: r.low })); if (r.down) return void w.check('he wins the fight at its foot', false, w.text(await w.is())); }
    await goes(w, [from[0], from[2]], 0.6, 12); const was = await w.is(); if (!(await line(w, `on to ${what}`, { at: iron, floor }))) return;
    // (men down there who saw him climb: nothing is offered until they give up)
    const alone = async () => { if ((await w.is()).after) await w.until((q) => !q.after, 30); }; await alone();
    let v = await goes(w, view, 0.6); if (!v.use) { const t = Date.now(); w.say('   nothing offered yet. The page says:', (await w.words(500)).slice(-260)); v = await w.until((q) => q.use, 14); w.say(`   then, after ${((Date.now() - t) / 1000).toFixed(1)} s:`, w.text(v)); } w.check('something is to be seen from here', !!v.use, w.text(v)); if (v.use) { await w.key('KeyE'); await w.wait(7000); v = await w.is(); w.check('and he stands there again after it', v.st === 'move' && Math.abs(v.y - floor) < 0.8, w.text(v)); }
    await alone();
    v = await goes(w, chest, 0.9); w.check('there is something to open', /Open/.test(v.use ?? ''), w.text(v)); await w.key('KeyE'); await w.wait(1500); v = await w.is(); w.check('and it is open now', !/Open/.test(v.use ?? ''), w.text(v)); w.check('it cost him nothing', v.hp >= was.hp, `${was.hp} to ${v.hp}`);
    if (down) { const [gap, over, low] = down; await goes(w, gap, 0.4); await goes(w, over, 0.5, 3); await w.wait(1800); v = await w.is(); w.check('and a leap brings him down again', Math.abs(v.y - low) < 0.6 && v.hp > 0, w.text(v)); }
  }];
}
