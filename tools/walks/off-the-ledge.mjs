// Does a person get off a spot where the chain's player stood for good? He is put there and tries by keys, each of eight ways from the same spot: walking, leaping, a dash. The log says where each try brought him, and first
// what his body touches there. In Sparrow Town, 68 m under the folded stair he had come over, he stood for 76 s with the arrow 40 m straight below him, and the strict run was over at mission 3 (24 December 2026).
//   node tools/walk-there.mjs off-the-ledge <commit>
const PLACES = { 'on the ledge in Sparrow Town': [197.4, 164.4, 186.3], /* (and by the noodle counter under the red door, where mission 4 begins: 75 s, something at knee height nearly all round him) */ 'by the counter in Red Door': [169.1, 192, 46.4] }, WAYS = 8, /** m along the ground, or down: so far off he is away */ AWAY = 1.5;
/** (in the page) every solid body within 2.5 m of his middle: how near, its kind (the group's bits), shape, middle, half its size */
const ROUND = () => {
  const { hero, fight } = window.one.game, { x, y, z } = hero.pos, me = { x, y: y + 0.9, z }, f = (v) => +v.toFixed(2), all = []; fight.phys.world.forEachCollider((c) => {
    if (c.isSensor()) return; const p = c.projectPoint(me, true); if (!p) return; const d = Math.hypot(p.point.x - me.x, p.point.y - me.y, p.point.z - me.z), t = c.translation(), h = c.shape.halfExtents, r = c.rotation(); if (d > 2.5 || (d < 0.01 && Math.abs(t.x - x) < 0.01)) return;
    all.push({ d: f(d), bits: (c.collisionGroups() >>> 16).toString(16), shape: c.shape.type, touches: [p.point.x, p.point.y, p.point.z].map(f), at: [t.x, t.y, t.z].map(f), ...(h && { half: [h.x, h.y, h.z].map(f), yaw: Math.round(2 * Math.atan2(r.y, r.w) * 57.3) }) });
  }); return all.sort((a, b) => a.d - b.d).slice(0, 12);
};
const him = (w) => w.p.evaluate(() => { const { hero: h, fight } = window.one.game; return { x: h.pos.x, y: h.pos.y, z: h.pos.z, st: h.st, on: !!h.grounded, hp: Math.round(100 * fight.fighter.hp / fight.fighter.maxHp) }; });
const says = (v) => `${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.z.toFixed(1)} ${v.st}${v.on ? '' : ', in the air'}, health ${v.hp} %`, looks = (w, yaw) => w.p.evaluate((a) => { const { cam } = window.one.game; cam.yaw = a; cam.pitch = 0.1; }, yaw), lets = async (w) => { for (const k of ['KeyW', 'ShiftLeft', 'Space']) await w.p.keyboard.up(k); };
const TRIES = {
  walks: async (w) => { await w.p.keyboard.down('KeyW'); await w.wait(3000); },
  leaps: async (w) => { await w.p.keyboard.down('KeyW'); await w.wait(150); await w.key('Space', 80); await w.wait(1500); },
  dashes: async (w) => { await w.p.keyboard.down('KeyW'); await w.key('ShiftLeft', 80); await w.wait(1200); },
};
export default [
  ['the page', 120, async (w) => { await w.open('?city=city'); }],
  ...Object.entries(PLACES).flatMap(([where, at]) => [[`what is round him ${where}`, 60, async (w) => { await w.put(at, w.SOUTH, 2000); w.say(`   put at ${at.join(' ')}: he stands at ${says(await him(w))}`); for (const b of await w.p.evaluate(ROUND)) w.say(`      ${JSON.stringify(b)}`); }],
    ...Object.entries(TRIES).map(([name, tries]) => [`${where} he ${name} each way`, 200, async (w) => {
      let free = 0; for (let i = 0; i < WAYS; i++) {
        await lets(w); await w.put(at, w.SOUTH, 900); const a = await him(w), yaw = (i * Math.PI * 2) / WAYS; await looks(w, yaw); await w.wait(150); await tries(w); await lets(w); let b = await him(w); for (let k = 0; k < 24 && !b.on; k++) { await w.wait(250); b = await him(w); }
        const far = Math.hypot(b.x - a.x, b.z - a.z), down = a.y - b.y; if (far > AWAY || down > AWAY) free++; w.say(`   ${name}, looking to x ${(-Math.sin(yaw)).toFixed(1)}, z ${(-Math.cos(yaw)).toFixed(1)}: ${far.toFixed(1)} m off, ${down.toFixed(1)} m down, from ${says(a)} to ${says(b)}`);
      } w.check(`${where} he gets away when he ${name}`, free > 0, `${free} of ${WAYS} ways`);
    }])]),
];
