// What burns and bursts is drawn where it hurts (src/yard/fire.ts), without a renderer.
import { expect, it } from 'vitest';
import type { InstancedBufferGeometry, InstancedMesh, Mesh } from 'three/webgpu';
import { M } from '../../src/metrics';
import { Fire } from '../../src/yard/fire';
import { yard } from '../foes/yard';

const many = (o: unknown): number => ((o as Mesh).geometry as InstancedBufferGeometry).instanceCount;
async function seen(kind: string, z: number) {
  const r = await yard({ level: 12, seed: 5 }), f = r.add(kind, 0, z), fire = new Fire(r.fight), [puffs, lines, lights, tins] = fire.group.children; f.wake();
  return { r, f, puffs, lines, lights, tins: tins as InstancedMesh, run: (secs: number, each: () => boolean | void) => r.run(secs, () => { r.fighter.hp = r.fighter.maxHp; fire.update(M.tick); return !!each(); }) };
}

it('draws the flame as far and as wide as it hurts, and ends it when he is staggered', async () => {
  const { r, f, puffs, run } = await seen('torch', -3.4), at = (puffs as Mesh).geometry.attributes.aAt; let far = 0, side = 0, burnt = 0, most = 0;
  run(14, () => {
    if (!f.mind?.look?.k) return burnt > 1.2; burnt += M.tick; const n = many(puffs); most = Math.max(most, n); if (burnt < 0.6) return;
    for (let i = 0; i < n; i++) { const x = at.getX(i) - f.pos.x, z = at.getZ(i) - f.pos.z, d = Math.hypot(x, z), a = Math.atan2(x, z) - f.facing; if (at.getW(i) < 0.15 || at.getY(i) < f.pos.y + 0.4) continue; far = Math.max(far, d); if (d > 2.5) side = Math.max(side, Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))); }
  });
  expect(burnt).toBeGreaterThan(1.2); expect(most).toBeGreaterThan(90); expect(far).toBeGreaterThan(3.6); expect(far).toBeLessThan(5.2); expect(side).toBeGreaterThan(0.28); expect(side).toBeLessThan(0.62);
  run(12, () => !!f.mind?.look?.k); f.crack(2); let after = Infinity; run(0.9, () => { after = many(puffs); }); expect(after).toBeLessThan(30); expect(r.fight.foes).toContain(f);
}, 30_000);

it('draws the red line from the marksman to where it ends, for as long as he aims', async () => {
  const { f, lines, run } = await seen('marksman', -16), to = (lines as Mesh).geometry.attributes.aTo, from = (lines as Mesh).geometry.attributes.aFrom; let on = 0, hot = 0, wrong = 0;
  run(8, () => { const { line, hot: h } = f.mind!.look!; if (many(lines) !== (line ? 1 : 0)) wrong++; if (!line || !many(lines)) return; on += M.tick; if (h && from.getW(0) === 1) hot += M.tick; if (Math.hypot(to.getX(0) - line.x, to.getZ(0) - line.z) > 0.01) wrong++; });
  expect(on).toBeGreaterThan(1.5); expect(hot).toBeGreaterThan(0.3); expect(wrong).toBe(0);
}, 30_000);

it('draws the tin on its way, its light as wide as it reaches, and a burst when it goes off', async () => {
  const { r, f, tins, lights, puffs, run } = await seen('grenade', -9), spot = (lights as Mesh).geometry.attributes.aSpot; let on = 0, reach = 0, burst = 0, gone = false; r.fight.on((e) => { if (e.type === 'blast') gone = true; });
  run(12, () => { if (gone) { burst = Math.max(burst, many(puffs)); return burst > 60; } if (!tins.count) return; on += M.tick; reach = spot.getW(0); });
  expect(on).toBeGreaterThan(1.4); expect([2.6, 3]).toContain(Math.round(reach * 10) / 10); expect(burst).toBeGreaterThan(60); expect(f.alive).toBe(true);
}, 30_000);
