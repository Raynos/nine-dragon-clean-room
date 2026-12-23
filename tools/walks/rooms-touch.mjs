// The first room one can go into (src/districts/porters-row/indoors.ts) on an upright phone, by fingers only: in, something to do, a tap in the dark, and out again.
// The lens is turned by script, as a thumb's drag would.
export const touch = true, save = 'after-mission-6', as = { level: 6, coins: 100 }, size = { width: 390, height: 844 };
const DOOR = { x: -231.7, y: 250.1, z: 204.8 }, FLOOR = 253.6, STICK = [86, 640], ROOM = { out: 0, x: 0, z: 0 };
const now = (w) => w.p.evaluate(() => { const { hero, cam } = window.one.game, p = hero.pos; return { x: p.x, y: p.y, z: p.z, room: !!window.__city.dress.indoors.room, riding: cam.riding, wade: hero.wade, side: getComputedStyle(document.querySelector('.mmo-side')).visibility }; });
const inside = (v) => v.room && Math.abs(v.y - FLOOR) < 0.3;
/** the thumb on the stick, until he is there: a place in the room's own metres */
async function goes(w, [lx, lz], near = 0.35, secs = 8) {
  const x = ROOM.x + Math.cos(ROOM.out) * lx + Math.sin(ROOM.out) * lz, z = ROOM.z - Math.sin(ROOM.out) * lx + Math.cos(ROOM.out) * lz; let down = false, v = await w.is();
  for (let t = 0; t < secs && Math.hypot(v.x - x, v.z - z) > near; t += 0.05) {
    const off = await w.p.evaluate(([x, z]) => { const { hero, cam } = window.one.game, d = Math.atan2(hero.pos.x - x, hero.pos.z - z) - cam.yaw, t = Math.atan2(Math.sin(d), Math.cos(d)), by = Math.max(-0.35, Math.min(0.35, t)); cam.yaw += by; return t - by; }, [x, z]);
    if (!down) { down = true; await w.finger.down(1, ...STICK); } await w.finger.move(1, STICK[0] - 48 * Math.sin(off), STICK[1] - 48 * Math.cos(off)); await w.wait(50); v = await w.is();
  }
  if (down) await w.finger.up(1); await w.wait(350); return w.is();
}
/** what stands there to be tapped, with nothing over it: its middle */
const sees = (w, words) => w.p.evaluate((words) => { const is = new RegExp(words, 'i'); for (const e of document.querySelectorAll('button, .hint-box, [role=button]')) { const r = e.getBoundingClientRect(); if (!r.width || !is.test(e.textContent.trim())) continue; const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); if (top && (top === e || e.contains(top))) return { at: [r.x + r.width / 2, r.y + r.height / 2], says: e.textContent.trim().slice(0, 40), wide: Math.round(r.width), high: Math.round(r.height) }; } return null; }, words);
const taps = async (w, words) => { const it = await sees(w, words); if (it) { w.say(`   he taps "${it.says}", ${it.wide} by ${it.high}`); await w.tap(...it.at, 80); } return it; };
const goesIn = async (w) => {
  await w.put(DOOR, w.WEST, 900); const it = await taps(w, '^Go in'); if (!w.check('the door can be tapped', !!it)) return false; await w.until(async () => inside(await now(w)), 8); await w.wait(900); const v = await now(w);
  const f = await w.p.evaluate(() => window.one.game.hero.facing); ROOM.out = f - Math.PI; ROOM.x = v.x - Math.sin(ROOM.out); ROOM.z = v.z - Math.cos(ROOM.out); return w.check('he stands in the room', inside(v), JSON.stringify(v));
};
export default [
  ['opens', 180, (w) => w.arrives('west-market/stop')],
  ['in', 40, async (w) => { if (await goesIn(w)) w.check('map and contract are gone', (await now(w)).side === 'hidden'); }],
  ['does', 60, async (w) => { await goes(w, [-1.0, -0.35]); const it = await taps(w, 'Read a ticket'); w.check('a ticket can be read by a tap', !!it, w.text(await w.is())); await w.wait(900); w.check('and it says something', /paid in full|Friday|hems/.test(await w.words(900))); }],
  ['out', 60, async (w) => {
    await goes(w, [0, 1.2]); const it = await taps(w, '^Go out'); if (!w.check('the way out can be tapped', !!it, w.text(await w.is()))) return;
    /* (a finger that taps on in the dark) */ await w.wait(150); await w.tap(...it.at, 80); await w.wait(150); await w.tap(...it.at, 80); await w.until(async () => !(await now(w)).room, 8); await w.wait(1500); const v = await now(w);
    w.check('he is out, and stays out', !v.room && !v.riding && v.wade === 1 && Math.abs(v.y - 250.1) < 0.6, JSON.stringify(v)); w.check('map and contract are back', v.side !== 'hidden');
  }],
  ['stick', 60, async (w) => { const a = await now(w); await w.finger.down(1, ...STICK); await w.finger.move(1, STICK[0], STICK[1] + 48); await w.wait(900); await w.finger.up(1); await w.wait(200); const b = await now(w); w.check('and the stick is his', Math.hypot(a.x - b.x, a.z - b.z) > 0.6, JSON.stringify(b)); }],
];
