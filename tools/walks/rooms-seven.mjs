// Every room with something for the hands (src/districts/*/indoors.ts), by keys: in at its door, on his feet to where it is done, done by a good hand, paid once, left half way
// once, and out again. rooms-seven-touch.mjs does the same with fingers on an upright phone.
export const save = 'after-mission-6', as = { level: 6, coins: 100 }, opens = ['west-market'];
/** the rooms are still shut to players: take a line out as its room is opened */
export const sets = [['porters-row', 'moulds'], ['porters-row', 'drawers'], ['porters-row', 'tasting'], ['west-market', 'darkroom'], ['west-market', 'crickets'], ['west-market', 'cloth'], ['west-market', 'weights']].map(([of, id]) => [`src/districts/${of}/indoors.ts`, `shut: true, id: '${id}'`, `id: '${id}'`]);
/** its card, the place before its door and the way he looks there, the middle of its floor, the way out through its door, how deep it is; what is done, where, and what it pays */
const ROOMS = [
  { id: 'moulds', door: { x: -231.39, y: 250.1, z: 200.4 }, faces: 4.65, mid: [-234.8, 197.28], out: 1.51, deep: 3.4, word: 'Knock out a cake', at: [-0.1, 0.4], coins: 14 },
  { id: 'drawers', door: { x: -232.42, y: 250.1, z: 217.06 }, faces: 4.68, mid: [-236.2, 219.44], out: 1.54, deep: 3.6, word: 'Open drawers for her', at: [-0.15, -0.75], coins: 16 },
  { id: 'tasting', door: { x: -233.31, y: 250.1, z: 238.36 }, faces: 4.7, mid: [-236.98, 235.42], out: 1.56, deep: 3.6, word: 'Pour for him', at: [0, 0.45], coins: 14 },
  { id: 'darkroom', door: { x: -227.55, y: 250.1, z: 156.35 }, faces: 4.58, mid: [-231.34, 158.26], out: 1.44, deep: 3.2, word: 'Rock the tray', at: [-0.05, -0.1], coins: 14 },
  { id: 'crickets', door: { x: -220.33, y: 250.1, z: 123.57 }, faces: 4.41, mid: [-223.04, 119.81], out: 1.27, deep: 3.6, word: 'Listen for him', at: [0.1, -0.65], coins: 14 },
  { id: 'cloth', door: { x: -207.2, y: 250.1, z: 66.49 }, faces: 4.43, mid: [-210.24, 62.6], out: 1.29, deep: 4.2, word: 'Take the other bird', at: [0, -0.8], coins: 16 },
  { id: 'weights', door: { x: -202.84, y: 250.1, z: 48.45 }, faces: 4.43, mid: [-207.11, 50.23], out: 1.29, deep: 3.4, word: 'Weigh three parcels', at: [0, -0.15], coins: 14 },
];
const FLOOR = 253.6, KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD'], STICK = [86, 640], GLASS = [250, 470];
const now = (w) => w.p.evaluate(() => { const { hero, cam } = window.one.game, p = hero.pos; return { x: p.x, y: p.y, z: p.z, room: !!window.__city.dress.indoors.room, riding: cam.riding, wade: hero.wade }; });
/** what a good hand would do now, how far it is, and whether his hands are at it */
const hand = (w) => w.p.evaluate(() => { let q = null; window.one.game.scene.traverse((o) => { if (o.name.startsWith('for his hands')) q = o.userData.round(); }); return q ? { ...q.wise(), done: q.done, count: q.count, at: window.one.playing?.hands === 'none', prompt: window.one.playing?.prompt?.text ?? null } : null; });
const place = (r, [lx, lz]) => ({ x: r.mid[0] + Math.cos(r.out) * lx + Math.sin(r.out) * lz, z: r.mid[1] - Math.sin(r.out) * lx + Math.cos(r.out) * lz });
/** on his feet to a place in the room */
async function goes(w, r, to, touch, secs = 5) {
  const { x, z } = place(r, to), held = new Set(); let down = false, v = await w.is();
  for (let t = 0; t < secs && Math.hypot(x - v.x, z - v.z) > 0.25; t += 0.05) {
    if (touch) { const off = await w.p.evaluate(([x, z]) => { const { hero, cam } = window.one.game, d = Math.atan2(hero.pos.x - x, hero.pos.z - z) - cam.yaw, t = Math.atan2(Math.sin(d), Math.cos(d)), by = Math.max(-0.35, Math.min(0.35, t)); cam.yaw += by; return t - by; }, [x, z]); if (!down) { down = true; await w.finger.down(1, ...STICK); } await w.finger.move(1, STICK[0] - 48 * Math.sin(off), STICK[1] - 48 * Math.cos(off)); }
    else { const yaw = await w.p.evaluate(() => { const e = window.one.game.camera.matrixWorld.elements; return Math.atan2(-e[8], -e[10]); }), a = Math.atan2(x - v.x, z - v.z) - yaw, f = Math.cos(a), s = -Math.sin(a), want = new Set([f > 0.38 && 'KeyW', f < -0.38 && 'KeyS', s > 0.38 && 'KeyD', s < -0.38 && 'KeyA'].filter(Boolean)); for (const k of KEYS) if (want.has(k) !== held.has(k)) { if (want.has(k)) { held.add(k); await w.p.keyboard.down(k); } else { held.delete(k); await w.p.keyboard.up(k); } } }
    await w.wait(50); v = await w.is();
  }
  for (const k of held) await w.p.keyboard.up(k); if (down) await w.finger.up(1); await w.wait(300); return w.is();
}
/** the box with these words, if nothing lies over it: its middle */
const box = (w, words) => w.p.evaluate((words) => { const is = new RegExp(words, 'i'); for (const e of document.querySelectorAll('.hint-box')) { const r = e.getBoundingClientRect(); if (!r.width || !is.test(e.textContent.trim())) continue; const x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); if (top && (top === e || e.contains(top))) return [x, y]; } return null; }, words);
const presses = async (w, words, touch) => { if (!touch) { await w.key('KeyE'); return true; } const at = await box(w, words); if (at) await w.tap(...at, 80); return !!at; };
/** does it, as a good hand would, until it is done; `most`: stops half way */
async function plays(w, touch, most = 45) {
  const held = new Set(), key = async (k, on) => { if (on === held.has(k)) return; if (on) { held.add(k); await w.p.keyboard.down(k); } else { held.delete(k); await w.p.keyboard.up(k); } }; let q = await hand(w), slid = false, holds = false;
  for (let t = 0; t < most && q && q.at && !q.done; t += 1 / 60) {
    if (touch) {
      if (Math.abs(q.x) + Math.abs(q.y) > 0.12) { if (!slid) { slid = true; await w.finger.down(3, ...GLASS); } await w.finger.move(3, GLASS[0] + q.x * 80, GLASS[1] - q.y * 80); } else if (slid) { slid = false; await w.finger.up(3); }
      if (q.press) { const at = await box(w, '.'); if (at) await w.tap(...at, 70); await w.wait(120); } else if (q.held !== holds) { if (q.held) { const at = await box(w, '.'); if (at) { holds = true; await w.finger.down(4, ...at); } } else { holds = false; await w.finger.up(4); } }
    } else {
      await key('KeyA', q.x < -0.12); await key('KeyD', q.x > 0.12); await key('KeyW', q.y > 0.12); await key('KeyS', q.y < -0.12); if (q.press) { await w.key('KeyE'); await w.wait(120); } else await key('KeyE', q.held);
    }
    await w.wait(16); q = await hand(w);
  }
  for (const k of [...held]) await key(k, false); if (slid) await w.finger.up(3); if (holds) await w.finger.up(4); return q;
}
const part = (r, touch) => [r.id, 150, async (w) => {
  await w.put(r.door, r.faces, 1200); let d = await w.until((q) => /Go in/.test(q.use ?? ''), 8); /* (the street's patrol may come by: no door opens for whoever is followed) */ if (/they're after you/.test(d.use ?? '') && !touch) { await w.e.fight(40); await w.put(r.door, r.faces, 800); d = await w.until((q) => /Go in/.test(q.use ?? ''), 8); } if (!w.check('the door can be opened', /Go in/.test(d.use ?? ''), w.text(d))) return;
  if (!w.check('he can press it', await presses(w, '^Go in', touch))) return; await w.until(async () => (await now(w)).room, 8); await w.wait(1600); let v = await now(w); if (!w.check('he stands in the room', v.room && v.riding && Math.abs(v.y - FLOOR) < 0.3, JSON.stringify(v))) return;
  let at = await goes(w, r, r.at, touch); if (!w.check(`on his feet to it: ${r.word}`, at.use === r.word, w.text(at))) return;
  /* (half way, and up again) */ await presses(w, r.word, touch); await w.wait(700); let q = await hand(w); w.check('his hands are at it', !!q?.at, JSON.stringify(q)); await plays(w, touch, 2);
  if (r.id === 'cloth') await w.until(async () => !(await hand(w))?.at, 25); else if (touch) { await w.finger.down(3, ...GLASS); await w.finger.move(3, GLASS[0], GLASS[1] + 90); await w.wait(1100); await w.finger.up(3); } else { await w.p.keyboard.down('KeyS'); await w.wait(1000); await w.p.keyboard.up('KeyS'); } await w.wait(400);
  const was = await w.is(); q = await hand(w); w.check('he can stand up half way, with nothing paid', q && !q.at && was.coins === d.coins, JSON.stringify(q));
  at = await goes(w, r, r.at, touch); await presses(w, r.word, touch); await w.wait(700); q = await plays(w, touch); w.check('it can be done', !!q?.done, JSON.stringify(q)); await w.wait(1300); w.say('   it says:', (await w.words(900)).slice(-260)); await w.wait(1500);
  const paid = await w.is(); w.check(`it paid ${r.coins}, once`, paid.coins === was.coins + r.coins, `${was.coins} to ${paid.coins}`); q = await hand(w); w.check('and his hands are his own again', !q?.at, JSON.stringify(q));
  at = await goes(w, r, [0, r.deep / 2 - 0.45], touch); if (!w.check('he gets to the way out', /Go out/.test(at.use ?? ''), w.text(at))) return; await presses(w, '^Go out', touch); await w.until(async () => !(await now(w)).room, 8); await w.wait(900); v = await now(w); w.check('he is out before its door', !v.room && !v.riding && v.wade === 1 && Math.hypot(v.x - r.door.x, v.z - r.door.z) < 0.8, JSON.stringify(v));
}];
export const walks = (touch) => [['opens', 180, (w) => w.arrives('west-market/stop')], ...ROOMS.map((r) => part(r, touch))];
export default walks(false);
