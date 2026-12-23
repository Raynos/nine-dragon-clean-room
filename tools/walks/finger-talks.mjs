// On a phone nothing of the stick is there while Luk or Tsang talks (src/zone/head-talk.ts): does one finger on Skip get him out, at the first word and later on?
export const touch = true, save = 'after-mission-6';

const there = (w, id) => w.p.evaluate((n) => { const k = Object.keys(window.one.game.marks).find((q) => q === n || q.endsWith(`/${n}`)), m = k && window.one.game.marks[k]; return m && { x: m.at.x, y: m.at.y, z: m.at.z, facing: m.facing }; }, id);
const skip = (w) => w.p.evaluate(() => { const b = document.querySelector('.talk-skip'), c = b?.getBoundingClientRect(); if (!c?.width || b.disabled) return null; const x = c.x + c.width / 2, y = c.y + c.height / 2, on = document.elementFromPoint(x, y); return { x, y, w: c.width, h: c.height, mine: on === b || b.contains(on) }; });
const use = (w) => w.p.evaluate(() => { const c = [...document.querySelectorAll('.hint-box')].find((b) => /Talk to/.test(b.textContent) && b.getBoundingClientRect().width)?.getBoundingClientRect(); return c?.width ? { x: c.x + c.width / 2, y: c.y + c.height / 2 } : null; });
const talks = (w) => w.p.evaluate(() => document.body.classList.contains('watches'));
/** `waits`: ms of the talk that he hears before he has had enough */
const one = (id, stop, far) => [id, 170, async (w) => {
  if (!(await w.arrives(stop))) return; let at = null; await w.until(async () => (at = await there(w, id)), 30); if (!w.check(`${id} has his place`, !!at)) return;
  for (const waits of [300, 4000]) {
    await w.put([at.x + Math.sin(at.facing) * far, at.y + 0.1, at.z + Math.cos(at.facing) * far], at.facing + Math.PI, 1500);
    const v = await w.until((q) => q.use, 20); if (!w.check(`one can talk to ${id}`, !!v.use, w.text(v))) return; const u = await use(w); if (!w.check('and a finger can press that', !!u, JSON.stringify(u))) return; await w.tap(u.x, u.y); await w.until(() => talks(w), 5); if (!w.check(`${id} talks, and the stick is gone`, await talks(w), await w.words(200))) return;
    await w.wait(waits); const b = await skip(w); if (!w.check(`after ${waits / 1000} s of it Skip is there for a finger`, !!b && b.mine && b.w >= 36 && b.h >= 28, JSON.stringify(b))) return;
    await w.tap(b.x, b.y); await w.until(async () => !(await talks(w)), 3); w.check('one tap, and the talk is over', !(await talks(w)));
    await w.finger.down(1, 150, 260); await w.wait(100); await w.finger.move(1, 150, 200); await w.wait(300); const m = await w.p.evaluate(() => window.one.input.move); await w.finger.up(1); w.check('the stick is his again', Math.hypot(m?.x ?? 0, m?.y ?? 0) > 0.3, JSON.stringify(m));
    if (waits === 300) await w.open(); // (the fight has begun)
  }
}];
export default [['opens', 120, (w) => w.open()], one('luk', 'west-market/stop', 2.4), one('tsang', 'station-road/travel', 3)];
