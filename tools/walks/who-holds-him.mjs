import { mission } from '../zone/mission-kit.mjs';
import { freeGround } from '../zone/free-ground.mjs';
// Mission 13 lands on Station Road's bridge at 119, 211, -13.8 and doesn't walk on (24 December 2026): this plays the glide and then says what stands within 2 m of him, whoever put it there.
const HANDS = 'tests/one/m13-hands.ts', M = mission({ id: 'm13', hands: HANDS, begins: { 'glide to ten-past': ['window', 'glide', [1, 357.35, -52.2]] } });
export const save = 'night-market', url = M.page, brings = [HANDS];
export default [
  ...M.parts([M.plays('glide', 'ten-past', 110)]),
  ['what stands round him', 60, async (w) => {
    const all = await w.p.evaluate(() => {
      const { game } = window.one, h = game.hero.pos, { phys } = game.fight.place, out = []; phys.world.forEachCollider((c) => {
        const t = c.translation(), e = c.halfExtents?.() ?? null, r = e ? Math.hypot(e.x, e.z) : 1; if (Math.abs(t.x - h.x) > r + 2 || Math.abs(t.z - h.z) > r + 2 || t.y - (e?.y ?? 1) > h.y + 2.4 || t.y + (e?.y ?? 1) < h.y - 0.4) return;
        const n = (v) => +v.toFixed(2), q = c.rotation(); out.push({ at: [n(t.x), n(t.y), n(t.z)], half: e && [n(e.x), n(e.y), n(e.z)], turn: n(2 * Math.atan2(q.y, q.w) * 57.3), groups: c.collisionGroups().toString(16), shape: c.shapeType(), on: c.isEnabled() });
      });
      const f = (v) => ({ x: v.x, y: v.y, z: v.z }); return { him: f(h), vel: f(game.hero.vel), st: game.hero.st, held: [...(game.hand?.down ?? [])], playing: game.playing?.to ?? null, all: out };
    });
    w.say(JSON.stringify({ ...all, all: all.all.length })); for (const c of all.all) w.say('  ', JSON.stringify(c)); await freeGround(w, (a, b) => [119 + b, 211, -12 + a], [-5, 6], [-6, 6], 0.5);
  }],
];
