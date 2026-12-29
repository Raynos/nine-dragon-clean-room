// Check the solved palms against the rendered iron, not the requested wrist targets.
import { Mesh, Vector3 } from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Game } from '../../pages/one/types';
import { ZHEN } from '../../src/duel/body';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import { REN } from '../../src/one/m18/that-night';
import { stands } from '../../src/one/m20/both-hands';
import { his, Pull } from '../../src/one/m20/lever';
import { moves } from '../../src/one/roof/roof';
import { LATCH, pullAt, stroke } from '../../src/one/roof/pull';

const id = 'roof grip sample', game = { id } as Game;
const rig = moves({}, id);
const bar = rig.arm.children[1] as Mesh;
bar.geometry.computeBoundingBox();
const centre = bar.geometry.boundingBox!.getCenter(new Vector3());
const dt = 1 / 60;

test.each(['alone', 'shared', 'zhen', 'ren', 'try'] as const)('hands stay on the switch through the pull, release and catch (%s)', role => {
  const who = role === 'zhen' ? ZHEN : role === 'ren' ? REN : HIM;
  const body = create(who.params, who.seed, 'heroPhone');
  const pull = new Pull();
  let worst = 0, phase = 0;
  for (let frame = -30; frame < 410; frame++) {
    if (frame >= 0) pull.tick(dt, frame < 89 || frame > 126);
    const k = role === 'ren' ? Math.min(1, pull.k) : role === 'try' ? .035 * Math.min(1, pull.k) : pull.k;
    const { at, dips, contact } = pullAt(rig.own, k, role === 'ren' ? 'alone' : role);
    const st = role === 'shared' || role === 'alone' ? his(game, k, role === 'shared')
      : stands(at, Math.PI / 2, { armed: role === 'try', dips, contact });
    if (role === 'zhen' || role === 'ren') st.pos.y = 0;
    rig.own.lever(stroke(k));
    rig.arm.updateMatrixWorld(true);
    body.update(dt, st);
    body.group.updateMatrixWorld(true);
    if (frame < 0) continue;
    const p = centre.clone().applyMatrix4(bar.matrixWorld);
    const grips = role === 'shared' ? [-.274, -.08] : role === 'zhen' ? [.22] : role === 'try' ? [-.2] : [-.2, .2];
    for (const [i, dz] of grips.entries()) {
      const g = body.sockets[i ? 'gripR' : 'gripL'].getWorldPosition(new Vector3());
      const gap = Math.hypot(g.x - p.x, g.y - p.y, g.z - p.z - dz);
      if (gap > worst) { worst = gap; phase = k; }
    }
  }
  expect(pull.lost).toBe(1);
  expect(pull.k).toBe(2);
  expect(worst, `maximum gap at ${phase}`).toBeLessThan(.036);
});

test('neither end of the moving switch can sink through the wet deck', () => {
  expect(stroke(2)).toBe(LATCH);
  let low = Infinity;
  for (let i = 0; i <= 120; i++) {
    rig.own.lever(i / 120 * LATCH);
    rig.arm.updateMatrixWorld(true);
    for (const m of rig.arm.children as Mesh[]) {
      const v = m.geometry.getAttribute('position');
      for (let j = 0; j < v.count; j++) low = Math.min(low, new Vector3().fromBufferAttribute(v, j).applyMatrix4(m.matrixWorld).y);
    }
  }
  expect(low).toBeGreaterThan(.006);
  expect(low).toBeLessThan(.015);
});
