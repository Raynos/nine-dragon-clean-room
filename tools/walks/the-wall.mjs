// The Wall, its first part, by keys: from the quay's stop into the yard, up by the iron, along the wires on the roof, over the edge into the caged balcony, along
// the ledge to the bricks, and whom he hears there. Then he is paid, the log says nothing more of it, and the page opened again finds him the same.
export const save = 'after-mission-6', as = { level: 8, coins: 600 }, url = '?city=city';
const ID = 'the-wall', KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
/** (src/districts/riverside/end-wall.ts, in the city's metres) */
const YARD = [-73.23, -67.02], IRON = [-72.66, -70.93], ROOF = 77, LEDGE = 73.8, WINDOWS = [[-71.88, -74.62], [-71.17, -79.89]], DRAIN = [-76.34, -73.03], CAGE = [-75.85, -71.55], SHELF = [-77.25, -71.67], HERE = [-79.36, -72.04];
const now = (w) => w.p.evaluate((id) => {
  const o = window.one, q = o.visit.quests, h = o.game.hero.pos, r = (v) => +v.toFixed(1), cam = o.game.camera, rows = [...document.querySelectorAll('.track, #tracker, .tasks')].map((e) => e.innerText).join(' ');
  return { at: [r(h.x), r(h.y), r(h.z)], st: o.game.hero.st, lens: [r(cam.position.x), r(cam.position.y), r(cam.position.z)], step: q.save.on[id] ?? null, talk: o.words.talking, line: o.words.line, prompt: o.playing?.prompt?.text ?? null, xp: o.visit.earner.total, coins: o.visit.earner.person.coins, log: rows.includes('wire') };
}, ID);
const said = (v) => JSON.stringify(v), until = async (w, yes, secs) => { let v = await now(w); for (let i = 0; i < secs * 5 && !yes(v); i++) { await w.wait(200); v = await now(w); } return v; };
const looks = (w, [x, z]) => w.p.evaluate(([x, z]) => { const { hero, cam } = window.one.game; cam.yaw = Math.atan2(x - hero.pos.x, z - hero.pos.z) + Math.PI; }, [x, z]);
/** by keys to a place on the floor he stands on */
async function goes(w, [x, z], near = 0.4, secs = 8) {
  const held = new Set(); for (let t = 0; t < secs; t += 0.06) {
    const v = await w.is(); if (Math.hypot(x - v.x, z - v.z) < near) break; const yaw = await w.p.evaluate(() => { const e = window.one.game.camera.matrixWorld.elements; return Math.atan2(-e[8], -e[10]); });
    const a = Math.atan2(x - v.x, z - v.z) - yaw, f = Math.cos(a), r = -Math.sin(a), want = new Set([f > 0.38 && 'KeyW', f < -0.38 && 'KeyS', r > 0.38 && 'KeyD', r < -0.38 && 'KeyA'].filter(Boolean));
    for (const k of KEYS) if (want.has(k) !== held.has(k)) { if (want.has(k)) { held.add(k); await w.p.keyboard.down(k); } else { held.delete(k); await w.p.keyboard.up(k); } } await w.wait(60);
  }
  for (const k of held) await w.p.keyboard.up(k); await w.wait(300); return w.is();
}
const listens = async (w) => { await w.p.keyboard.down('KeyE'); for (let i = 0; i < 80; i++) await w.wait(17); await w.p.keyboard.up('KeyE'); await w.wait(500); };

export default [
  ['yard', 150, async (w) => {
    if (!(await w.open())) return; if (!(await w.arrives('riverside/stop'))) return; w.check('at the stop nothing begins by itself', (await now(w)).step === null, said(await now(w)));
    await goes(w, [-70, -68.5], 0.8, 10); await goes(w, YARD, 0.6, 10); const v = await until(w, (x) => x.step === 'wire', 6); w.check('under the iron the wire is his to follow', v.step === 'wire', said(v)); w.check('and the screen says how he gets up', /Hook/.test(v.prompt ?? ''), said(v)); w.say('   it says:', await w.words(500));
    // (the iron hangs steeply over him: from whichever side he comes, his line has to have it when he stands)
    const holds = async (from) => { await w.wait(900); const id = await w.p.evaluate(() => window.one.game.hero.hook?.id ?? null); w.check(`his line has the iron when he comes from the ${from}`, /end-of-the-row/.test(id ?? ''), String(id)); };
    await holds('east'); await goes(w, [-78.4, -66.6], 0.6, 8); await goes(w, YARD, 0.5, 8); await holds('west'); await goes(w, [-72.4, -60.5], 0.6, 8); await goes(w, YARD, 0.5, 8); await holds('south');
  }],
  ['roof', 100, async (w) => {
    let v = {}; for (let i = 0; i < 3; i++) { await looks(w, IRON); await w.wait(300); await w.key('KeyQ'); await w.wait(3200); v = await w.is(); if (Math.abs(v.y - ROOF) < 0.6) break; w.say('   not yet:', w.text(v)); await goes(w, YARD, 0.4, 5); }
    if (!w.check('his line brings him on to the roof', Math.abs(v.y - ROOF) < 0.6, w.text(v))) return;
    for (const [i, at] of WINDOWS.entries()) { await goes(w, at, 0.6, 10); const x = await now(w); w.check(`he can listen at wire ${i + 1}`, x.prompt === 'Listen at it', said(x)); await listens(w); w.check('it goes to a window, and he is as far as before', (await now(w)).step === 'wire'); }
    await goes(w, DRAIN, 0.6, 10); const x = await now(w); w.check('he can listen at the one over the end of the house', x.prompt === 'Listen at it', said(x)); await listens(w); await w.wait(800); w.check('that is not the end of it', (await now(w)).step === 'wire', said(await now(w)));
  }],
  ['ledge', 100, async (w) => {
    let v = await goes(w, CAGE, 0.5, 6); await w.wait(800); v = await w.is(); if (v.st === 'hang') { /* (he ran, and caught the bars from inside: the page tells him how to let go) */ await w.key('ShiftLeft'); await w.wait(1200); await goes(w, CAGE, 0.5, 4); v = await w.is(); } if (!w.check('over the edge he comes down in the cage', Math.abs(v.y - LEDGE) < 0.4, w.text(v))) return; const was = await now(w);
    await goes(w, SHELF, 0.4, 6); await goes(w, HERE, 0.5, 6); let x = await until(w, (q) => q.talk, 8); if (!w.check('at the bricks somebody speaks to him', x.talk, said(x))) return;
    const lines = new Set(); for (let i = 0; i < 60 && x.talk; i++) { if (x.line && !lines.has(x.line)) { lines.add(x.line); w.check(`"${x.line}": the lens is out in the open, and near`, x.lens[2] > -72.9 && Math.hypot(x.lens[0] - HERE[0], x.lens[2] - HERE[1]) < 4, said(x)); } await w.key('Enter'); await w.wait(350); x = await now(w); }
    w.check('all five lines', lines.size === 5, [...lines].join(', ')); x = await until(w, (q) => q.xp > was.xp, 15); await w.wait(1500); x = await now(w); w.check('the first part is paid', x.xp > was.xp && x.coins > was.coins, `${x.xp - was.xp} xp, ${x.coins - was.coins} coins`); w.check('the log shows no step he can\'t do', !x.log, said(x)); w.check('he stands there, his own man again', x.st === 'move' && !x.talk, said(x));
  }],
  ['back', 100, async (w) => {
    // (he goes back the way he came: from the cage up to the roof with two leaps. And the rail holds him who runs at it)
    await goes(w, [-79.0, -70.4], 0.2, 2.5); let v = await w.is(); w.check('the rail holds him', Math.abs(v.y - LEDGE) < 0.4, w.text(v)); await goes(w, CAGE, 0.5, 6); await looks(w, [-75.9, -76]); await w.wait(200);
    for (let i = 0; i < 3 && (v = await w.is()).y < ROOF - 0.4; i++) { await w.p.keyboard.down('KeyW'); await w.key('Space'); await w.wait(330); await w.key('Space'); await w.wait(1100); await w.p.keyboard.up('KeyW'); await w.wait(300); } v = await w.is(); w.check('and with two leaps he is on the roof again', Math.abs(v.y - ROOF) < 0.6, w.text(v));
    await w.again('on the roof');
  }],
];
