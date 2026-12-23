// The radio mender's room on the tea lodging in West Market (src/districts/west-market/room.ts), as long as it is boarded up: from the road up by the iron, in by the
// door, the box in the corner, the set on the desk, out by the window, in by the hatch and out by the door. All by keys.
export const save = 'after-mission-6', as = { level: 6, coins: 100 }, opens = ['west-market'], reads = [['src/districts/west-market/where.ts', 'SHUT: boolean = true', 'SHUT: boolean = false']];
const KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
/** by keys to that place, as the lens stands; `jump`: he leaps so many m on */
const goes = async (w, x, z, { near = 0.35, secs = 7, jump = Infinity } = {}) => {
  const held = new Set(), from = await w.is(); let v = from, leapt = false;
  for (let t = 0; t < secs; t += 0.05) {
    v = await w.is(); if (Math.hypot(x - v.x, z - v.z) < near && v.st === 'move') break;
    const yaw = await w.p.evaluate(() => { const e = window.one.game.camera.matrixWorld.elements; return Math.atan2(-e[8], -e[10]); }), a = Math.atan2(x - v.x, z - v.z) - yaw, f = Math.cos(a), r = -Math.sin(a), want = new Set([f > 0.38 && 'KeyW', f < -0.38 && 'KeyS', r > 0.38 && 'KeyD', r < -0.38 && 'KeyA'].filter(Boolean));
    for (const k of KEYS) if (want.has(k) !== held.has(k)) { if (want.has(k)) { held.add(k); await w.p.keyboard.down(k); } else { held.delete(k); await w.p.keyboard.up(k); } }
    if (!leapt && Math.hypot(v.x - from.x, v.z - from.z) > jump) { leapt = true; await w.key('Space'); } await w.wait(50);
  }
  for (const k of held) await w.p.keyboard.up(k); await w.wait(350); return w.is();
};
const by = (v, x, z, y, far = 0.6) => Math.hypot(v.x - x, v.z - z) < far && Math.abs(v.y - y) < 0.7;

export default [
  ['arrive', 150, (w) => w.arrives('west-market/stop')],
  ['up', 60, async (w) => {
    let v = {}; for (const at of [[-200.6, 250.2, 64.2], [-201.5, 250.2, 63.9], [-203, 250.2, 63.5]]) { await w.put(at, -1.82, 900); await w.key('KeyQ'); await w.wait(3200); v = await w.is(); w.say('   from', at.join(' '), 'by Q to', w.text(v)); if (v.y > 257) break; }
    w.check("the iron brings him up to the lodging's roof", v.y > 257, w.text(v)); if (v.y < 257) await w.put([-207.6, 259.7, 62.6], -1.82, 900);
  }],
  ['door', 30, async (w) => { await goes(w, -208.69, 62.38); const v = await goes(w, -211.11, 61.77); w.check('he walks in by the door', by(v, -211.11, 61.77, 259.7, 0.7), w.text(v)); }],
  ['box', 40, async (w) => {
    await goes(w, -211.4, 58.9); /* (right up to it: from a metre off, the set on the desk is nearer to him, and E tunes that) */ const was = await goes(w, -211.85, 57.66, { near: 0.25 }); if (!w.check('the box in the corner can be opened', /Open/.test(was.use ?? ''), w.text(was))) return; await w.key('KeyE'); await w.wait(2500);
    const v = await w.is(); w.say('   it says:', await w.words(420)); w.check('coins were in it', v.coins > was.coins, `${was.coins} to ${v.coins} coins, ${v.use}`); /* (no Escape: nothing is open, and it would bring the pause) */
  }],
  ['radio', 50, async (w) => {
    const v = await goes(w, -210.83, 58.5); if (!w.check('the set can be tuned', /Tune/.test(v.use ?? ''), w.text(v))) return; await w.key('KeyE'); await w.wait(1300); const a = await w.words(600); w.say('   the set:', a);
    await w.p.keyboard.down('KeyD'); await w.wait(1500); await w.p.keyboard.up('KeyD'); await w.wait(700); const b = await w.words(600); w.say('   tuned:', b); w.check('tuning does something', a !== b); await w.key('KeyE'); await w.wait(900); const e = await w.is(); w.check('he gets up from it', e.st === 'move', w.text(e));
  }],
  ['window', 40, async (w) => { await goes(w, -211.96, 62.3); const v = await goes(w, -212.6, 65, { jump: 0.5, secs: 5, near: 0.6 }); w.check('he is out by the window', v.z > 64.2 && v.hp > 0, w.text(v)); }],
  ['hatch', 40, async (w) => {
    await w.put([-212.1, 262.9, 61.52], w.NORTH, 900); const up = await w.is(); if (!w.check('he stands on its roof', up.y > 262, w.text(up))) return;
    /* (step by step: at a run he is over the hole before he falls) */ let v = up; for (let i = 0; i < 14 && v.y > 262; i++) v = await goes(w, -211.58, 59.48, { near: 0.1, secs: 0.1 }); await w.wait(900); const e = await w.is(); w.check('he drops in by the hatch, unhurt', Math.abs(e.y - 259.63) < 0.4 && e.hp === up.hp, `${w.text(v)}; then ${w.text(e)}`);
  }],
  // (the game notes once a second where he stands: he has to stand there for longer before the page closes)
  ['again', 100, async (w) => { const was = await goes(w, -211.11, 61.77), v = await goes(w, -208.4, 62.4); w.check('he goes out by the door', by(was, -211.11, 61.77, 259.7) && v.x > -209.2, `${w.text(was)}; then ${w.text(v)}`); await w.wait(2500); await w.again('before the room'); }],
];
