// Mission 5 opened at each of its beats, as when the page is opened again in the middle of it.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { mission } from '../../src/one/m5-play';
import { HeroBody } from '../../src/yard/bodies';
import { Desk, noPictures, order } from './m5-desk';

// (a ball for a finished head: like one it hangs on the group, is never left out by the lens, and its bounds are those of the pose it was made in)
vi.mock('../../src/faces/worn', async () => { const { Mesh, SphereGeometry } = await import('three/webgpu'); return { Worn: { on: async (body: HeroBody['body']) => { const at = body.rig.restPos[body.rig.id.eyeL], ball = new Mesh(new SphereGeometry(0.12, 6, 4).translate(0, at.y, 0)); ball.name = 'finished'; ball.frustumCulled = false; body.group.add(ball); return null; } } }; });
vi.mock('../../src/one/fong', () => ({ marketOf: async () => null }));

describe('mission 5, opened again', () => {
  beforeAll(noPictures);
  // (one test for each beat: all of them in one ran out of its time on a busy machine)
  it.each(order)('can be gone on with from %s, as after a reload', async (id) => { const d = new Desk(); d.run.begin(id); expect(await d.until(() => d.run.phase === 'on', 5), id).toBe(true); await d.until(() => false, 0.6); expect(d.run.phase, id).not.toBe('broken'); d.run.stop(); }, 100_000);
});
