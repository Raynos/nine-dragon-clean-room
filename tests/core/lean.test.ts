// He walks beside a wall on ground that leans, 3 to 30%, and never sticks, never goes into the wall and never leaves the ground (B6).
import { describe, expect, it } from 'vitest';
import { Physics, type BoxCol } from '../../src/core/physics';
import { Bot, box, rig } from '../bot';
import { leaning, walk } from './lean';

const LEANS = [0.03, 0.1, 0.2, 0.3], PUSH = [0.1, 0.5, 1.1];

describe.each([['slabs', false], ['triangles', true]] as const)('beside a wall, on ground of %s', (_, tris) => {
  for (const along of [0, 0.1, 0.3]) it(`that climbs ${along * 100}% along it and leans 3 to 30% to it or from it`, async () => {
    for (const lean of LEANS) for (const across of [lean, -lean]) {
      const l = { across, along, tris }, p = await leaning(l);
      for (const up of [1, -1] as const) for (const push of PUSH) for (const hard of [0.3, 1]) {
        const w = walk(p, l, push, hard, up, 1), what = `leans ${across}, ${up > 0 ? 'up' : 'down'}, stick ${push} at ${hard}`;
        expect(w.stuck, what).toBeLessThan(0.05);
        // (pushed hard against a wall he slows down, on level ground too)
        expect(w.pace, what).toBeGreaterThan(push < 1 ? 0.85 : 0.35);
        expect(w.in, what).toBeLessThan(0.02); expect(w.under, what).toBeLessThan(0.01); expect(w.air, what).toBe(0);
      }
    }
  }, 60000);
});

const rad = (deg: number): number => (deg * Math.PI) / 180;

// The checker found him dead still with the stick a degree or two into the wall of a lane that climbs and leans to it (B6)
describe.each([['smooth', 0], ['of blocks 2 cm out of line', 0.02], ['of blocks 5 cm out of line', 0.05]] as const)('along a wall %s, with the stick 0.5 to 15 degrees into it', (_, rough) => {
  it.each([false, true])('he keeps his speed on every slope (triangles: %s)', async (tris) => {
    for (const across of [0, 0.03, 0.1, 0.3]) for (const along of [0, 0.1, 0.3]) {
      const l = { across, along, tris, rough }, p = await leaning(l);
      for (const up of [1, -1] as const) for (const deg of [0.5, 1, 2, 3, 4, 7, 9, 15]) {
        const w = walk(p, l, rad(deg), 1, up, 1.5, 0.36 + rough), what = `leans ${across}, climbs ${along}, ${up > 0 ? 'up' : 'down'}, ${deg} degrees`;
        expect(w.stuck, what).toBeLessThan(0.05); expect(w.pace, what).toBeGreaterThan(0.85); expect(w.air, what).toBe(0);
        if (!rough) expect(w.in, what).toBeLessThan(0.02); expect(w.under, what).toBeLessThan(0.01);
      }
    }
  }, 60000);
});

describe('what the check is worth', () => {
  it('it fails the slide as it was, which left him to Rapier when nothing was in the way ahead: stuck at 1 degree, and not at 7', async () => {
    const l = { across: 0.1, along: 0.1, tris: false }, p = await leaning(l);
    type Any = (...a: never[]) => unknown; const phys = p.phys as unknown as Record<'slide' | 'sweepThin', Any>, slide = phys.slide.bind(phys), sweep = phys.sweepThin.bind(phys);
    let aside = false; // (only with nothing in the way ahead does it feel level and a hand's width to its sides)
    phys.sweepThin = (...a) => { const [, , , , vy, , max] = a as number[]; if (vy === 0 && max < 0.06) aside = true; return sweep(...a); };
    phys.slide = (...a) => { const out = a[3] as object, was = { ...out }; aside = false; const did = slide(...a); if (!aside) return did; Object.assign(out, was); return false; };
    expect(walk(p, l, rad(1), 1, 1, 1.5, 0.36).stuck).toBeGreaterThan(0.5); expect(walk(p, l, rad(7), 1, 1, 1.5, 0.36).stuck).toBeLessThan(0.05);
  });
  it('it fails the controller as it was: stuck on a lean of 10%', async () => {
    const l = { across: 0.1, along: 0.1, tris: false }, p = await leaning(l);
    (p.phys as unknown as { slide: () => boolean }).slide = () => false;
    expect(walk(p, l, 0.5, 1, 1, 1).stuck).toBeGreaterThan(0.5);
  });
});

describe('along a wall', () => {
  it('that bends towards him, and into a corner that he does not climb out of', async () => {
    const t = 0.35, bend: BoxCol = { ...box(2 - 4 * Math.sin(t), 52, -8 - 4 * Math.cos(t), 0.2, 3, 5), rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) } };
    const p = await rig([box(2.5, 52, 0, 0.5, 3, 8.2), bend, box(-3, 52, -16, 6, 3, 0.5)]), b = new Bot(p, { x: 1.4, y: 50, z: 6 });
    b.stick(0.4, -0.9);
    let wait = 0, worst = 0, z = 6;
    b.run(6, () => { wait = z - b.hero.pos.z < 0.02 ? wait + 1 : 0; worst = Math.max(worst, wait); z = b.hero.pos.z; return z < -14; });
    expect(z).toBeLessThan(-14); expect(worst).toBeLessThan(4);
    b.run(2); expect(b.hero.pos.y).toBeLessThan(50.1); expect(b.hero.pos.z).toBeGreaterThan(-15.5);
  });
  it('up a stair, held against the wall', async () => {
    const steps: BoxCol[] = []; for (let i = 0; i < 16; i++) steps.push(box(0, 50 + (i + 1) * 0.09, -2 - i * 0.35 - 3, 2, (i + 1) * 0.09, 3.175));
    for (const push of [0.1, 0.5, 0.9]) for (const hard of [0.3, 1]) {
      const p = await rig([box(2.5, 54, -6, 0.5, 4, 10), ...steps]), b = new Bot(p, { x: 1.5, y: 50, z: 1 });
      b.stick(Math.sin(push) * hard, -Math.cos(push) * hard);
      expect(b.run(12, () => b.hero.pos.y > 52.8), `stick ${push} at ${hard}, got to ${b.hero.pos.y}`).toBe(true);
    }
  });
});
it('passes a solid\'s switch on only when it changes: told again, the library goes through the whole city', async () => {
  const p = await Physics.create(), body = p.addStatic([{ x: 0, y: 0, z: 0, hx: 1, hy: 1, hz: 1 }]), c = body.collider(0), raw = (c as unknown as { colliderSet: { raw: object } }).colliderSet.raw; let n = 0;
  const heard = new Proxy(raw, { get: (o, k) => { const v = Reflect.get(o, k) as unknown; if (k === 'coSetEnabled') n++; return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(o) : v; } }); (c as unknown as { colliderSet: { raw: object } }).colliderSet.raw = heard;
  c.setEnabled(true); expect([n, c.isEnabled()]).toEqual([0, true]); c.setEnabled(false); c.setEnabled(false); expect([n, c.isEnabled()]).toEqual([1, false]); c.setEnabled(true); expect([n, c.isEnabled()]).toEqual([2, true]);
});
