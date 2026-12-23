// The way of by-the-arrow.mjs on an upright phone, by the thumb on the stick. The lens is turned by script, as the other thumb's drag would.
import { parts } from './by-the-arrow.mjs';

export const touch = true, save = 'night-market', size = { width: 390, height: 844 };
const STICK = [86, 640];
export default parts(async (w, to, until) => {
  const end = Date.now() + 4000; let down = false, v = await w.is(), n = 0;
  while (Date.now() < end && Math.hypot(v.x - to.x, v.z - to.z) > 0.3) {
    if (++n % 6 === 0 && await until()) break;
    const off = await w.p.evaluate(([x, z]) => { const { hero, cam } = window.one.game, d = Math.atan2(hero.pos.x - x, hero.pos.z - z) - cam.yaw, t = Math.atan2(Math.sin(d), Math.cos(d)), by = Math.max(-0.35, Math.min(0.35, t)); cam.yaw += by; return t - by; }, [to.x, to.z]);
    if (!down) { down = true; await w.finger.down(1, ...STICK); } await w.finger.move(1, STICK[0] - 54 * Math.sin(off) * 0.9, STICK[1] - 54 * Math.cos(off)); await w.wait(34); v = await w.is();
  }
  if (down) await w.finger.up(1); await w.wait(60);
});
