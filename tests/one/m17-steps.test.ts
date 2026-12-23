// The waltz as the feet have it: each comes down on its beat, none slides while it stands, and the legs reach. In the hall's own dance, both bodies.
import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { KWAN_BODY } from '../../src/foes/bosses/kwan-body';
import { create, type Hero } from '../../src/hero/hero';
import { COURIER } from '../../src/hero/params';
import type { HeroState } from '../../src/hero/state';
import { IN_BLACK } from '../../src/one/m17/people';
import { RING } from '../../src/one/m17/ballroom';
import { Steps, lands, pace, quarter } from '../../src/one/m17/steps';

const bone = (b: Hero, n: 'footL' | 'footR' | 'hips'): THREE.Vector3 => b.bones[b.rig.id[n]]!.getWorldPosition(new THREE.Vector3());
it('left, right, left; right, left, right; and she on the other foot', () => { expect([0, 1, 2, 3, 4, 5].map((b) => lands(b, true)).join('')).toBe('LRLRLR'); expect(lands(0, false)).toBe('R'); let s = 0; for (let i = 0; i < 3000; i++) s += pace(i / 1000) / 3000; expect(s).toBeCloseTo(1, 1); });
it.each([['he', IN_BLACK.params, IN_BLACK.outfit, true], ['he at 1.75 m', COURIER, IN_BLACK.outfit, true], ['she', KWAN_BODY.params, KWAN_BODY.outfit, false]] as const)('%s: down on the beat, and standing until the next', (name, params, outfit, leads) => { for (const stick of [0, RING.leads]) {
  const b = create(params, 1, 'npc', { outfit: { ...outfit, held: null } }), feet = new Steps(b, leads), beat = 0.72, dt = 1 / 60; let at = 0, x = 0, z = 0, gone = 0, sunk = 0, slid = 0, off = 0, high = 0, low = 9, long = 0; const was: Partial<Record<'L' | 'R', THREE.Vector3>> = {}, down: Record<'L' | 'R', number[]> = { L: [], R: [] };
  const sole = { L: b.rig.restPos[b.rig.id.footL].y, R: b.rig.restPos[b.rig.id.footR].y };
  for (let i = 0; i < 60 * 14; i++) {
    at += dt / beat; const bar = Math.floor(at / 3), e = quarter(at / 3 - bar), yaw = (bar % 2 ? 1 - e : e) * Math.PI / 2 - Math.PI / 4; /* (as in the hall: she goes backwards where he goes on, and both swing round the middle between them) */ gone += (RING.goes + stick) * pace(at) * dt; x = -Math.sin(yaw) * RING.apart / 2; z = (leads ? gone : -gone) - Math.cos(yaw) * RING.apart / 2; feet.tick(dt, { x, z, yaw }, at, beat, 0, (n) => {
      const t = at + n, B = Math.floor(t / 3), E = quarter(t / 3 - B), Y = (B % 2 ? 1 - E : E) * Math.PI / 2 - Math.PI / 4; let g = gone; for (let j = 0; j < 8; j++) g += (RING.goes + stick) * pace(at + n * (j + 0.5) / 8) * n / 8 * beat; return { x: -Math.sin(Y) * RING.apart / 2, z: (leads ? g : -g) - Math.cos(Y) * RING.apart / 2, yaw: Y };
    });
    b.update(dt, { pos: { x, y: feet.rise, z }, facing: yaw, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: false } as HeroState); b.group.updateMatrixWorld(true); if (at < 3) { continue; }
    const anim = (b.anim as unknown as { feet: Record<'L' | 'R', { planted: boolean; x: number; z: number; pitch: number }> }).feet;
    for (const s of ['L', 'R'] as const) { const f = anim[s], p = new THREE.Vector3(f.x, 0, f.z), w = was[s]; if (f.planted) { if (!w) { down[s].push(at); was[s] = p; } else slid = Math.max(slid, w.distanceTo(p)); const real = bone(b, `foot${s}`); off = Math.max(off, Math.hypot(real.x - f.x, real.z - f.z)); high = Math.max(high, real.y - sole[s]); low = Math.min(low, real.y - sole[s]); } else { delete was[s]; } }
    if (i % 6 === 0) sunk = Math.max(sunk, b.rig.restPos[b.rig.id.hips].y - bone(b, 'hips').y); long = Math.max(long, Math.hypot(anim.L.x - anim.R.x, anim.L.z - anim.R.z));
  }
  const late = [...down.L, ...down.R].slice(2).map((t) => t - Math.floor(t)); console.log(`STEPS ${name}${stick ? ' in haste' : ''}: hips down ${sunk.toFixed(3)}, ${down.L.length}+${down.R.length} steps, late ${Math.max(...late).toFixed(2)} beats, slid ${slid.toFixed(4)}, ankle from ball ${off.toFixed(3)}, ankle ${low.toFixed(3)} to ${high.toFixed(3)} over where it is flat, longest ${long.toFixed(2)}`);
  expect(Math.max(...late)).toBeLessThan(0.06); expect(slid).toBeLessThan(0.002); expect(off).toBeLessThan(0.2); expect(low).toBeGreaterThan(-0.012); expect(low).toBeLessThan(0.015); expect(high).toBeGreaterThan(0.025); expect(long).toBeGreaterThan(0.3); expect(long).toBeLessThan(stick ? 0.72 : 0.52); expect(sunk).toBeLessThan(stick ? 0.14 : 0.08);
} });
