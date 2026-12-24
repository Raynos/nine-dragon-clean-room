// Two errands at the Foundry's tower and one at the lunch line, by keys: a warm lump from the pot line to Mrs. Loi's fire behind the houses; and whose tin has no number, asked from table to table.
export const save = 'after-mission-6', as = { level: 11, coins: 600 };
const Y = 64.05, UP = 250.12, RAD = Math.PI / 180;
/** who may have lost it, and where one stands to ask him */ const ASKED = [['the fitter at the first table', -117.6, -98.7], ['her at the second', -114.3, -122.9], ['Grease Bo', -115.1, -108.7], ['him at the third', -114.1, -128.6]];
const presses = async (w, word) => { const v = await w.until((q) => q.use?.includes(word), 6); if (!v.use?.includes(word)) return v; await w.wait(300); await w.key('KeyE'); await w.wait(1800); return { ...v, pressed: true }; };
const paid = async (w, was, what) => { const v = await w.until((q) => q.coins > was.coins || q.xp > was.xp || q.level > was.level, 5); return w.check(what, v.coins > was.coins || v.xp > was.xp || v.level > was.level, `${was.coins} to ${v.coins} coins, xp ${was.xp} to ${v.xp}`); };
export default [
  ['lump', 160, async (w) => {
    if (!(await w.arrives('foundry-homes/stop'))) return; const was = await w.is(), a = -23.4 * RAD; await w.put([-126 + 39.6 * Math.cos(a), Y + .1, 122 + 39.6 * Math.sin(a)], 0, 3500); const v = await presses(w, 'Take a warm lump'); if (!w.check('he takes a warm lump', !!v.pressed, w.text(v))) return;
    await w.put([-110.6, Y + .1, 82.6], -Math.PI * .75, 2500); const g = await presses(w, 'Give her the lump'); if (w.check('Mrs. Loi can be given it', !!g.pressed, w.text(g))) await paid(w, was, 'and he has something for it');
  }],
  ['tin', 200, async (w) => {
    const was = await w.is(); let asked = 0, v = was; await w.put([-114.8, UP + .1, -108.4], -Math.PI * .75, 5000);
    for (const [who, x, z] of ASKED) { await w.put([x, UP + .1, z], 0, 1800); const q = await presses(w, 'Ask about the tin'); if (q.pressed) asked++; else w.say('   ', `nothing to ask of ${who}:`, w.text(q)); v = await w.is(); if (v.coins > was.coins || v.xp > was.xp) break; }
    w.check('somebody has the tin with no number', v.coins > was.coins || v.xp > was.xp, `${asked} asked, ${was.coins} to ${v.coins} coins, xp ${was.xp} to ${v.xp}`);
  }],
];
