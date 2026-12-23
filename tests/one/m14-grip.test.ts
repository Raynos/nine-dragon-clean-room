// The weaker grip of mission 14 (src/one/m14/grip.ts): the hook slips off whoever he throws it at, the first time and then every fourth; it pulls nobody then,
// and him least of all; and once the beat is over it holds as always.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import type { FightEvent } from '../../src/combat/events';
import { Hand } from '../../src/combat/bot';
import { RULES } from '../../src/combat/data';
import { open, type Bout } from '../../src/kit/bout';
import { block } from '../../src/kit/grey';
import { M } from '../../src/metrics';
import { create } from '../../src/hero/hero';
import { HIM } from '../../src/hero/him';
import { idleState } from '../../src/hero/state';
import { bound, GRIP, PALM } from '../../src/one/m14/grip';

const yard = { id: 'grip', level: 14, yard: () => ({ solids: [block(-12, 12, -1, 0, -12, 12, 'floor')], spawn: { x: 0, y: 0, z: 4 }, facing: Math.PI }) } as unknown as Bout;
it('slips the first time and then every fourth, moves nobody by it, and holds again afterwards', async () => {
  const s = await open(yard, 1), hand = new Hand(), look = { yaw: 0, pitch: 0 }, pulled: number[] = [], heard: string[] = []; let n = 0; s.fight.on((e: FightEvent) => { if (e.type === 'yank' || e.type === 'reel') pulled.push(n); }); s.fight.shield = true;
  const game = { hero: s.hero, fight: s.fight, him: {}, scene: new THREE.Scene(), extras: new Set(), sound: (id: string) => heard.push(id) } as unknown as Game, steps = (k: number): void => { for (let i = 0; i < k; i++) { hand.now += M.tick; s.fight.tick(hand, look); } };
  const throws = async (): Promise<{ his: number; foe: number }> => { n++; for (const f of [...s.fight.foes]) s.fight.remove(f); const f = s.fight.spawn('cleaver_boy', 5, { x: 0, y: 0, z: -2 }, { committed: true }); s.hero.teleport({ x: 0, y: 0, z: 4 }, Math.PI); steps(Math.ceil((RULES.hookRest + 0.2) / M.tick)); f.pos.x = 0; f.pos.z = -2; s.hero.teleport({ x: 0, y: 0, z: 4 }, Math.PI); steps(2); const h = { ...s.hero.pos }, was = f.pos.z; hand.tap('grapple'); steps(12); return { his: Math.hypot(s.hero.pos.x - h.x, s.hero.pos.z - h.z), foe: f.pos.z - was }; };
  const bare = bound(game, { weak: true, fresh: true }); for (let i = 0; i < 2 * GRIP.every; i++) { const { his } = await throws(); expect(his, `throw ${n}`).toBeLessThan(0.3); }
  expect(pulled).toEqual([2, 3, 4, 6, 7, 8]); expect(heard.filter((x) => x === 'grapple_zip')).toHaveLength(2);
  bare(); await throws(); expect(pulled.at(-1)).toBe(9);
});
it('lies over his glove everywhere: no leather comes through between the first turn and the last', () => {
  const h = create(HIM.params, HIM.seed, 'hero'), st = idleState(), v = new THREE.Vector3(); for (let i = 0; i < 60; i++) h.update(1 / 60, st); h.group.updateMatrixWorld(true); const inv = h.sockets.gripL.matrixWorld.clone().invert(); let seen = 0, most = -1;
  h.group.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || !['skin', 'gear'].includes(m.name)) return; const { position, skinIndex } = m.geometry.attributes, left = m.skeleton.bones.map((b) => /L\d*$/.test(b.name) && !/leg|foot|toe|thigh|shin/i.test(b.name));
    for (let i = 0; i < position.count; i++) { if (!left[skinIndex.getX(i)]) continue; m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv); if (v.z < -0.045 || v.z > 0.01 || v.x < PALM.x || v.length() > 0.09) continue; const x = v.x - PALM.x, y = v.y - PALM.y, r = Math.hypot(x, y); let a = Math.atan2(y, x); for (let k = 0; k < 6; k++) { const e = PALM.out(a, v.z); a += Math.atan2(y, x) - Math.atan2(e.y - PALM.y, e.x - PALM.x); } const e = PALM.out(a, v.z); seen++; most = Math.max(most, r - Math.hypot(e.x - PALM.x, e.y - PALM.y)); } });
  expect(seen).toBeGreaterThan(40); expect(most, `m the hand stands out of the cloth, of ${seen} points`).toBeLessThan(0.0005);
});
