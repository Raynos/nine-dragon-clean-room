// The letter room on the letter walk: he comes in from the terrace by keys, round the counter to the pigeonholes, puts one letter in the wrong box and leaves; sorts a
// whole sack by the number keys, then one with the arrows and Enter; is paid, and his best time is still there when the page is opened again.
export const save = 'after-mission-6', as = { level: 17, coins: 600 };
// (it is in the room for this walk also before it is there for everybody)
export const reads = [['src/districts/letter-walk/zone.ts', "import { card } from './card';", "import { card } from './card';\nimport { post } from './sorting';"], ['src/districts/letter-walk/zone.ts', "keepers: ['tea'], quiet:", "keepers: ['tea'], sorting: [post], quiet:"]];
const RAD = Math.PI / 180, UP = 250.09, ID = 'letter-walk.post', WORD = 'Sort the post';
/** as src/districts/tower-walk/plan.ts measures it: in slice n, x along its face and z out from the wall */
const on = (n, x, z) => { const a = (n + .5) * 11.25 * RAD, t = 90 * RAD - a; return [120 + Math.cos(a) * 45 + Math.cos(t) * x + Math.sin(t) * z, UP, 140 + Math.sin(a) * 45 - Math.sin(t) * x + Math.cos(t) * z]; }, out = (n) => 90 * RAD - (n + .5) * 11.25 * RAD;
const now = (w) => w.p.evaluate((id) => {
  const root = document.querySelector('.sorting'), boxes = [...(root?.querySelectorAll('.box') ?? [])], mark = (e) => /a (\w+)$/.exec(e?.getAttribute('aria-label') ?? '')?.[1] ?? null, letter = mark(root);
  return { on: !!root && !root.hidden, letter, box: boxes.findIndex((b) => mark(b) === letter), all: boxes.map(mark), time: Number(document.querySelector('.dash:not([hidden]) b')?.textContent ?? NaN), best: window.one.visit.file.hero.get({ id: 'races' })?.best[id] ?? null, use: window.one.playing?.use?.()?.word ?? null };
}, ID);
const said = JSON.stringify, begins = async (w) => { await w.key('KeyE'); await w.wait(900); const v = await now(w); return w.check('he stands before nine boxes, and a letter leans under them', v.on && v.box >= 0 && new Set(v.all).size === 9, said(v)); };
/** letter after letter, as `puts` does it; somebody looks for half a second each time */
const sorts = async (w, puts) => { let v = await now(w), n = 0; const seen = []; for (; v.on && v.box >= 0 && n < 40; n++) { await puts(v.box); await w.wait(450); seen.push(v.letter); v = await now(w); } await w.wait(1800); const t = (await w.words(1600)).match(/[\d.]+ seconds\..{0,200}/)?.[0] ?? 'NOTHING'; w.say(`   ${n} letters:`, seen.join(' ')); w.say('   the result:', t); return { n, t }; };

export default [
  ['room', 90, async (w) => {
    if (!(await w.open())) return; await w.put(on(22, -2.2, 3.2), out(22) + Math.PI, 3000); for (const [x, z] of [[0, 2.6], [1.7, -.4], [1.9, -1.7], [1.85, -3], [1.2, -3.4]]) { const [a, , b] = on(22, x, z), r = await w.e.walk(a, b, .4, 8, { flat: true }); if (r.d > .9) w.say(`   still ${r.d.toFixed(1)} m off ${x}, ${z}`); }
    const v = await w.until((q) => q.use === WORD, 5); w.check('round the counter he comes to the pigeonholes', v.use === WORD, w.text(v));
  }],
  ['leaves', 40, async (w) => {
    const was = await w.is(); if (!(await begins(w))) return; let v = await now(w); await w.wait(1800); await w.key(`Digit${(v.box + 4) % 9 + 1}`); await w.wait(300); const wrong = await now(w); w.check('the wrong box gives it back, and costs three seconds', wrong.letter === v.letter && wrong.time >= 3, said(wrong));
    await w.key('KeyE'); await w.wait(900); v = await now(w); const is = await w.is(); w.check('E leaves, and nothing is paid', !v.on && v.best === null && is.coins === was.coins && is.xp === was.xp, `${said(v)}, ${w.text(is)}`); await w.p.keyboard.down('KeyS'); await w.wait(350); await w.p.keyboard.up('KeyS'); const at = await w.is(); w.check('and his keys are his own again', Math.hypot(at.x - is.x, at.z - is.z) > .2, w.text(at));
  }],
  ['numbers', 90, async (w) => {
    const [a, , b] = on(22, 1.15, -3.45); await w.e.walk(a, b, .4, 5, { flat: true }); const was = await w.is(); if (!(await begins(w))) return; const { n, t } = await sorts(w, (box) => w.key(`Digit${box + 1}`)), v = await now(w), is = await w.is();
    w.check('a whole sack by the numbers', n === 18 && /first sack/.test(t), t); w.check('his time is kept, and he is paid', v.best > 3 && (is.coins > was.coins || is.xp > was.xp || is.level > was.level), `${v.best}; ${w.text(is)}`);
  }],
  ['arrows', 120, async (w) => {
    await w.press('Once more'); await w.wait(900); let v = await now(w); if (!w.check('"Once more" begins anew', v.on && v.box >= 0, said(v))) return; let at = 4, first = true;
    const { n, t } = await sorts(w, async (box) => { if (first) { first = false; await w.key('ArrowUp'); await w.wait(80); } for (; at % 3 < box % 3; at++) await w.key('ArrowRight'); for (; at % 3 > box % 3; at--) await w.key('ArrowLeft'); for (; at < box; at += 3) await w.key('ArrowDown'); for (; at > box; at -= 3) await w.key('ArrowUp'); await w.key('Enter'); });
    w.check('a whole sack by the arrows', n === 18 && !/wrong box/.test(t), t); await w.press('Leave'); await w.wait(700); v = await now(w); w.check('he leaves', !v.on, said(v));
  }],
  ['again', 60, async (w) => { const { best } = await now(w); await w.again('before the pigeonholes'); const v = await now(w); w.check('his best is still there', v.best === best && best > 3, String(v.best)); }],
];
