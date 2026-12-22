// Two swords that meet (F2): steel is on steel in the very picture of the hit, nobody's arm is bent for it, and the blades do not go through each other.
import { describe, expect, it } from 'vitest';
import { create } from '../../src/hero/hero';
import { COURIER } from '../../src/hero/params';
import type { HeroState } from '../../src/hero/state';
import { Clash, nearest, SHOULDER, STICK, WRIST } from '../../src/scene/clash';
import { CROSS, nameOf } from '../../src/scene/clash-clips';

const stands = (x: number, z: number, facing: number): HeroState => ({ pos: { x, y: 0, z }, facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: true });
const tao = create(COURIER, 1, 'npcPhone'), zhen = create({ ...COURIER, height: 1.72, sex: 1 }, 2, 'npcPhone'), HIT = 1;
function run(fps: number, turns = true, x: number = CROSS.x, gap: number = CROSS.gap) {
  let hits = 0, hitAt = -1, t = 0;
  const c = new Clash({ hero: tao, st: stands(0, 0, 0), ...CROSS.tao, clip: nameOf(CROSS.tao.clip) }, { hero: zhen, st: stands(x, gap, Math.PI), ...CROSS.zhen, clip: nameOf(CROSS.zhen.clip) }, HIT, () => { hits++; hitAt = t; });
  // (the broken one: as the clips are, and no more)
  if (!turns) Object.assign(c, { solve: () => [0, 1].map(() => ({ armR: c.a.hero.bones[0].quaternion.clone().identity(), handR: c.a.hero.bones[0].quaternion.clone().identity() })) });
  if (!turns) for (const pair of (c as unknown as { turns: Record<string, { identity(): void }>[] }).turns) for (const q of Object.values(pair)) q.identity();
  let contact = 9, most = { shoulder: 0, wrist: 0 }, through = 0, side = 0, apart = 0;
  for (let i = 0; i <= c.length * fps; i++) {
    t = i / fps; c.show(t, 1 / fps);
    const [p, q] = [c.blade(c.a), c.blade(c.b)], n = nearest(...p, ...q), on = t >= HIT - 1e-9 && t <= HIT + STICK;
    if (on) contact = Math.min(contact, 9) === 9 ? n.gap : Math.max(contact, n.gap);
    for (const w of [0, 1] as const) { const a = c.turned(w); most = { shoulder: Math.max(most.shoulder, a.shoulder), wrist: Math.max(most.wrist, a.wrist) }; }
    const inner = n.on.every((o) => o > 0.001 && o < 0.999), s = Math.sign(p[1].clone().sub(p[0]).cross(q[1].clone().sub(q[0])).dot(q[0].clone().sub(p[0])));
    if (inner && side && s !== side && n.gap < 0.12) through++;
    side = inner ? s : 0; if (t > HIT + 0.5) apart = Math.max(apart, n.gap);
  }
  return { hits, hitAt, contact, most, through, apart };
}
describe('his cut on her parry', () => {
  it.each([60, 30, 24])('at %i a second: steel on steel within 3 cm for as long as they stand still, told once, in that very picture', (fps) => {
    const r = run(fps);
    expect(r.hits).toBe(1); expect(r.hitAt).toBeGreaterThanOrEqual(HIT - 1e-9); expect(r.hitAt).toBeLessThan(HIT + 1 / fps);
    expect(r.contact).toBeLessThan(0.03); expect(r.through).toBe(0); expect(r.apart).toBeGreaterThan(0.15);
    expect(r.most.shoulder).toBeLessThanOrEqual(SHOULDER + 1e-6); expect(r.most.wrist).toBeLessThanOrEqual(WRIST + 1e-6);
  });
  it('she stands ten centimetres elsewhere: as the clips are, the blades do not meet; with the turn they do', () => {
    expect(run(60, false, 0, 1.9).contact).toBeGreaterThan(0.03);
    const r = run(60, true, 0, 1.9); expect(r.contact).toBeLessThan(0.03); expect(r.most.shoulder).toBeLessThanOrEqual(SHOULDER + 1e-6);
  });
});
