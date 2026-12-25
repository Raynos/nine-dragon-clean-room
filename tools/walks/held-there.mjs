// Can a person get away from a place where the chain's player was held? He is stood there, and tries by keys what a person tries: walking each of eight ways, leaping that way, a dash, the hook. Every try begins
// from the same spot, and the log says how far it brought him. First it says what his body touches there. Seen on 24 December 2026: 87 s on one spot in Riverside, and with that the strict run was over.
//   node tools/walk-there.mjs held-there <commit>
/** the slit between the quay and the raft; and the corner at the quay's eastern end, where whoever walks straight on falls in */ const PLACES = { 'by the raft': [-9.2, 62.5, -79.4], 'in the corner': [1.1, 62.5, -80.9] };
const /** where he stood 3 s before that, up on the quay, and what the arrow then pointed at */ FROM = [-14.1, 64.5, -77.3], ARROW = [-6, 64, -78.5], WAYS = 8, /** m: so far from the spot he is away */ AWAY = 4;
/** (in the page) every solid body within 2.5 m of him: how near it is to his middle, which kind (the group's bits), its shape, middle and half its size */
const ROUND = () => {
  const { hero, fight } = window.one.game, { x, y, z } = hero.pos, me = { x, y: y + 0.9, z }, all = []; fight.phys.world.forEachCollider((c) => {
    if (c.isSensor()) return; const p = c.projectPoint(me, true); if (!p) return; const d = Math.hypot(p.point.x - me.x, p.point.y - me.y, p.point.z - me.z); if (d > 2.5 || (c.shape.type === 2 && d < 0.01 && Math.abs(c.translation().x - x) < 0.01)) return;
    const t = c.translation(), h = c.shape.halfExtents, r = c.rotation(), f = (v) => +v.toFixed(2); all.push({ d: f(d), inside: p.isInside, bits: (c.collisionGroups() >>> 16).toString(16), shape: c.shape.type, at: [t.x, t.y, t.z].map(f), ...(h && { half: [h.x, h.y, h.z].map(f), yaw: Math.round(2 * Math.atan2(r.y, r.w) * 57.3) }), near: [p.point.x, p.point.y, p.point.z].map(f) });
  }); return all.sort((a, b) => a.d - b.d).slice(0, 14);
};
/** the canal's raft: he calls it from the eastern landing while it lies at the western one, and lets himself down into its empty berth, at three places, as it comes. That is how he was held (mended in 1af9e42b) */
const RAFT = { west: [-30.6, 64.1, -78], east: [-11.6, 64.1, -78], drops: [-9.7, -11.6, -13.6], z: -80.3 }, raft = (w) => w.p.evaluate(() => window.one.game.rides.rides.find((r) => r.spec.id === 'floating-market')?.cars[0]?.pose.x ?? null);
const him = (w) => w.p.evaluate(() => { const h = window.one.game.hero; return { x: h.pos.x, y: h.pos.y, z: h.pos.z, st: h.st, on: !!h.grounded }; }), says = (v) => `${v.x.toFixed(2)} ${v.y.toFixed(2)} ${v.z.toFixed(2)} ${v.st}${v.on ? '' : ', in the air'}`, off = (v, a) => Math.hypot(v.x - a.x, v.z - a.z);
const looks = (w, yaw) => w.p.evaluate((a) => { const { cam } = window.one.game; cam.yaw = a; cam.pitch = 0.1; }, yaw), lets = async (w) => { for (const k of ['KeyW', 'ShiftLeft', 'Space', 'KeyQ']) await w.p.keyboard.up(k); };
const TRIES = {
  walks: async (w) => { await w.p.keyboard.down('KeyW'); await w.wait(4000); },
  leaps: async (w) => { await w.p.keyboard.down('KeyW'); for (let i = 0; i < 3; i++) { await w.key('Space', 80); await w.wait(330); await w.key('Space', 80); await w.wait(900); } },
  dashes: async (w) => { await w.p.keyboard.down('KeyW'); for (let i = 0; i < 2; i++) { await w.key('ShiftLeft', 80); await w.wait(900); } },
  hooks: async (w) => { for (let i = 0; i < 2; i++) { await w.key('KeyQ', 80); await w.wait(1500); } },
};
const from = async (w, at) => { await lets(w); await w.put(at, w.SOUTH, 1200); const a = await him(w); w.say(`   put at ${at.join(' ')}: he stands at ${says(a)}`); for (const b of await w.p.evaluate(ROUND)) w.say(`      ${JSON.stringify(b)}`); return a; };
export default [
  ['the page', 120, async (w) => { await w.open('?city=city'); }],
  ['he walks there as the arrow leads', 60, async (w) => {
    await w.put(FROM, w.SOUTH, 1500); let v = await him(w); w.say(`   from ${says(v)}`); await looks(w, Math.atan2(v.x - ARROW[0], v.z - ARROW[2])); await w.p.keyboard.down('KeyW');
    for (let i = 0; i < 24; i++) { await w.wait(250); v = await him(w); if (i % 2) w.say(`      ${says(v)}`); } await lets(w); for (const b of await w.p.evaluate(ROUND)) w.say(`      ${JSON.stringify(b)}`);
  }],
  ...Object.entries(TRIES).map(([name, tries]) => [`under the coming raft he ${name}`, 260, async (w) => {
    for (const x of RAFT.drops) {
      await lets(w); await w.put(RAFT.west, w.SOUTH, 800); let r = await raft(w); for (let i = 0; i < 40 && r !== null && r > RAFT.west[0] + 0.3; i++) { await w.wait(500); r = await raft(w); } if (!w.check('the raft lies in the west', r !== null && r < RAFT.west[0] + 0.3, `at x ${r}`)) return;
      await w.put(RAFT.east, w.SOUTH, 1500); const come = await raft(w); await w.put([x, 62.6, RAFT.z], w.SOUTH, 400); let v = await him(w); w.say(`   called from the landing it is at x ${come?.toFixed(1)}; he drops into its berth and stands at ${says(v)}`);
      for (let i = 0; i < 6; i++) { await w.wait(1500); v = await him(w); w.say(`      the raft at x ${(await raft(w))?.toFixed(1)}, he at ${says(v)}`); }
      let out = v.y > 63.7 ? 0 : null; for (let i = 0; i < WAYS && out === null; i++) { await looks(w, (i * Math.PI * 2) / WAYS); await w.wait(150); await tries(w); await lets(w); await w.wait(600); v = await him(w); w.say(`      ${name}, way ${i + 1}: he at ${says(v)}, the raft at x ${(await raft(w))?.toFixed(1)}`); if (v.y > 63.7) out = i + 1; }
      w.check(`from x ${x} he gets out when he ${name}`, out !== null, out === null ? `8 ways, and he is at ${says(v)}` : `after ${out} ways`);
    }
  }]),
  ...Object.entries(PLACES).flatMap(([where, HELD]) => Object.entries(TRIES).map(([name, tries]) => [`${where} he ${name} each way`, 200, async (w) => {
    await from(w, HELD); let free = 0; for (let i = 0; i < WAYS; i++) {
      await w.put(HELD, w.SOUTH, 700); const a = await him(w), yaw = (i * Math.PI * 2) / WAYS; await looks(w, yaw); await w.wait(150); await tries(w); const b = await him(w); await lets(w); await w.wait(600); const c = await him(w), far = Math.max(off(b, a), off(c, a)); if (far > AWAY || c.y > 63.7) free++;
      w.say(`   ${name}, looking to x ${(-Math.sin(yaw)).toFixed(1)}, z ${(-Math.cos(yaw)).toFixed(1)}: ${far.toFixed(1)} m, from ${says(a)} to ${says(c)}`);
    } w.check(`${where} he gets away when he ${name}`, free > 0, `${free} of ${WAYS} ways`);
  }])),
];
