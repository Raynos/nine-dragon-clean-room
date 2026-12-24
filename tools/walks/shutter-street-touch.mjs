// A beginner on an upright phone, by fingers: down Shutter Street to the first gang, their contract to its pay, and the new level that comes with it (tools/walks/shutter-street.mjs is the
// same street by keys). `w.gang` fights with keys, so the fight stands here, with the finger's own eyes.
import { UPRIGHT, byFinger } from '../zone/by-finger.mjs';
export const save = 'square', opens = ['shutter-street'], touch = true, size = UPRIGHT, JOB = 'Whose lock is it?';
export const as = { level: 1, coins: 0 };
const GANG = 'shutter-street.locks', Y = 250.12;
const paid = (w) => w.p.evaluate(() => window.one?.visit?.file?.hero?.live?.get('jobs')?.done ?? 0);
/** what stands large in the middle, each picture: the news of a level goes after three seconds */
const watch = (w) => w.p.evaluate(() => { window.told = []; let was = ''; const look = () => { requestAnimationFrame(look); const t = document.querySelector('.mmo-toast.on'), is = t ? t.innerText.replace(/\s+/g, ' ').trim() : ''; if (is && is !== was) window.told.push(is); was = is; }; look(); });
const told = (w) => w.p.evaluate(() => window.told ?? []);

export default byFinger([
  ['contract', 420, async (w) => {
    if (!(await w.arrives('dragon-gate/stop'))) return; await watch(w);
    /* (360 of the 520 to his second level are given to him: three men and the contract bring the rest, so that both pieces of news come together) */ await w.p.evaluate(() => { window.one.visit.earner.person.xp = 360; });
    for (const [x, z] of [[-4, 90], [-4, 97.4], [-11.55, 100.4], [-11.55, 126.8], [-11.5, 143], [1, 149.5], [1, 164], [4.9, 171.5], [4.9, 178], [4.8, 191], [1, 196]]) await w.e.walk(x, z, 1, 16, { flat: true });
    const start = await w.is(); w.check('down the street by finger', start.z > 190 && Math.abs(start.y - Y) < 0.6, w.text(start)); w.check('the contract is on his screen', (await w.words(4000)).includes(JOB)); await w.shot?.('contract');
    const had = await paid(w); let falls = 0;
    for (let i = 0; i < 9 && (await paid(w)) === had && falls < 3; i++) {
      await w.until((q) => q.men, 40, GANG); const m = await w.p.evaluate((id) => { const h = window.one.game.hero.pos, d = (q) => Math.hypot(q.pos.x - h.x, q.pos.z - h.z), f = window.one.game.fight.dens.of(id).filter((q) => q.alive && !q.yielded).sort((a, b) => d(a) - d(b))[0]; return f && { x: f.pos.x, z: f.pos.z }; }, GANG);
      if (m) await w.e.walk(m.x, m.z, 1.8, 14, { flat: true, until: async () => (await w.e.see())?.men.some((q) => q.d < 6) }); const r = await w.e.fight(70); await w.shot?.(`fight ${i}`); w.say('   a fight', JSON.stringify({ won: r.won, down: r.down, secs: r.secs, blows: r.blows, answers: r.answers, low: r.low, max: r.max, by: r.by })); if (r.down) { falls++; await w.wait(9000); }
    }
    await w.wait(1500); await w.shot?.('paid'); const now = await w.is(); w.check('the contract is paid', (await paid(w)) > had, `${falls} times down; ${start.coins} to ${now.coins} coins, xp ${start.xp} to ${now.xp}`); w.say('   told large:', (await told(w)).join(' | '));
  }],
  // the next gangs of the street, until he is at his second level: the news of it, and what it leaves on the screen
  ['level', 420, async (w) => {
    const start = await w.is(); let falls = 0; for (let i = 0; i < 14 && (await w.is()).level < 2 && falls < 4; i++) {
      await w.until((q) => q.men || q.level > 1, 45, GANG); const m = await w.p.evaluate((id) => { const h = window.one.game.hero.pos, d = (q) => Math.hypot(q.pos.x - h.x, q.pos.z - h.z), f = window.one.game.fight.dens.of(id).filter((q) => q.alive && !q.yielded).sort((a, b) => d(a) - d(b))[0]; return f && { x: f.pos.x, z: f.pos.z }; }, GANG);
      if (m) await w.e.walk(m.x, m.z, 1.8, 14, { flat: true, until: async () => (await w.e.see())?.men.some((q) => q.d < 6) }); const r = await w.e.fight(60); w.say('   a fight', JSON.stringify({ won: r.won, down: r.down, secs: r.secs, low: r.low, by: r.by })); if (r.down) { falls++; await w.wait(9000); }
    }
    const v = await w.until(async () => (await told(w)).some((t) => /Level 2/.test(t)), 12), all = await told(w); await w.shot?.('the new level'); w.check('he is at his second level', v.level === 2, w.text(v)); w.check('and it says so, large', all.some((t) => /Level 2/.test(t)), `${start.level} ${start.xp}: ${all.join(' | ')}`); await w.wait(4000); await w.shot?.('after it');
  }],
]);
