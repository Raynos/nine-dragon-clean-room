// Luk as he is drawn (src/foes/bosses/luk-view.ts), without a renderer: the pole is in his hands, the cans hang on it and never go through the floor.
import { expect, it } from 'vitest';
import { Mesh, Quaternion, Vector3 } from 'three';
import { ORDINARY } from '../../src/combat/bot';
import { POLE } from '../../src/foes/bosses/bodies';
import { lukIn, type LukEvent } from '../../src/foes/bosses/luk';
import { LukView } from '../../src/foes/bosses/luk-view';
import { M } from '../../src/metrics';
import { yard } from './yard';

const Y = 50;
it('the pole stays with his right hand and the cans on their ropes, to the end of the fight', async () => {
  const r = await yard({ level: 2, seed: 7 }), said: string[] = []; let view: LukView | null = null;
  const { foe, luk } = lukIn(r.fight, 2, { x: 0, y: Y, z: -6 }, 0, { tries: 2, on: (e: LukEvent) => { said.push(e.type); if (e.type === 'can') view?.cut(e.side); } }); foe.wake();
  view = new LukView(foe, luk); const { group, body: { body } } = view, v = new Vector3();
  const meshes: Mesh[] = []; group.traverse((m) => { if ((m as Mesh).isMesh) meshes.push(m as Mesh); });
  for (const m of meshes) { const a = m.geometry.getAttribute('position').array; let bad = 0; for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) bad++; expect(bad, `${m.name} has places that are no numbers`).toBe(0); }
  r.play(ORDINARY, 7, { ranged: false, hook: false, heavy: true }); let off = 0, low = 9, wrong = 0, parts = 0;
  const things = (view as unknown as { things: Record<'pole' | 'canLeft' | 'canRight', { position: Vector3; quaternion: Quaternion }> }).things;
  r.run(120, () => {
    r.fighter.hp = r.fighter.maxHp; view!.draw(M.tick, r.hero.pos); parts = Math.max(parts, luk.part);
    if (luk.look.stance !== 'knee') off = Math.max(off, body.sockets.gripR.getWorldPosition(v).distanceTo(things.pole.position));
    for (const c of [things.canLeft, things.canRight]) { low = Math.min(low, c.position.y - Y); if (!Number.isFinite(c.position.x + c.position.y + c.position.z)) wrong++; }
    return foe.yielded;
  });
  for (let i = 0; i < 180; i++) view.draw(M.tick, r.hero.pos);
  // (a square can lies on a side of its own, not on an edge: one of its short axes points straight up)
  const flat = [things.canLeft, things.canRight].map((c) => Math.max(...[new Vector3(1, 0, 0), new Vector3(0, 0, 1)].map((a) => Math.abs(a.applyQuaternion(c.quaternion).y))));
  console.log(`LUK VIEW off ${off.toFixed(2)} low ${low.toFixed(3)} part ${parts} yielded ${foe.yielded} said ${said.join(' ')} flat ${flat.map((f) => f.toFixed(3))} pole y ${(things.pole.position.y - Y).toFixed(2)}`);
  for (const f of flat) expect(f).toBeGreaterThan(0.98);
  expect(wrong).toBe(0); expect(parts).toBe(3); expect(foe.yielded).toBe(true);
  expect(off).toBeLessThan(0.5); expect(low).toBeGreaterThan(POLE.can[0] / 2 - 0.02); expect(things.pole.position.y - Y).toBeLessThan(0.1);
}, 60000);
