// The same as right-answers.test.ts, for everybody else: what the sign over an ordinary man says is true from the moment it lights. Each kind there is, alone.
import { expect, it } from 'vitest';
import { KINDS, type KindId } from '../../src/foes/data';
import type { Foe } from '../../src/foes/foe';
import { OWN_IDS } from '../../src/foes/kinds';
import type { Act } from '../../src/foes/mind';
import { M } from '../../src/metrics';
import { answer } from '../../src/mmo/hud/target';
import { yard } from './yard';

const LIGHT = 0.42, AFTER = [0, 0.35, 0.1, 0.22] as const, SECS = 15, DEEDS = new Set(['parry', 'dodge', 'jump']);
it('what the sign over an ordinary man says holds from its light on', async () => {
  const wrong: string[] = [], seen = new Map<string, number>(); let all = 0;
  for (const id of [...Object.keys(KINDS), ...OWN_IDS]) {
    const r = await yard({ level: 8, seed: 5 }), { fight, fighter, hero, hand, look } = r; let f: Foe;
    try { f = id in KINDS ? fight.spawn(id as KindId, 8, { x: 0, y: 50, z: -3 }) : r.add(id, 0, -3); } catch { continue; } f.wake();
    let one: { act: Act; does: string; at: number; done: boolean; hurt: boolean; since: number; left: number } | null = null, n = 0;
    fight.on((e) => { if (e.type === 'hurt' && one && e.tell === one.act.tell) one.hurt = true; });
    for (let t = 0; t < SECS && f.alive; t += M.tick) {
      hand.now += M.tick; fighter.hp = fighter.maxHp; hero.stamina = M.staminaMax; f.hp = f.maxHp; const a = f.act, dx = f.pos.x - hero.pos.x, dz = f.pos.z - hero.pos.z, d = Math.hypot(dx, dz); look.yaw = Math.atan2(-dx, -dz); hand.move.x = hand.move.y = 0;
      if (one && (a !== one.act || one.act.tell.struck) && (one.since += M.tick) > (one.act.a.strike === 'shot' ? 0.9 : 0.3)) { if (one.done && one.act.tell.struck) { all++; const k = `${id}/${one.act.a.id}`; seen.set(k, (seen.get(k) ?? 0) + 1); if (one.hurt) wrong.push(`${k}: ${one.does} ${one.left.toFixed(2)} s before it, ${d.toFixed(1)} m`); } one = null; }
      if (!one && a && !a.tell.struck && !a.a.feint && a.a.mul > 0) { const says = answer(fight, a.a, f); if (says && DEEDS.has(says[0])) one = { act: a, does: says[0], at: Math.min(a.tell.strikeAt - fight.time, LIGHT) - AFTER[n++ % 4]!, done: false, hurt: false, since: 0, left: 0 }; }
      const left = one ? one.act.tell.strikeAt - fight.time : 9; if (one && !one.done && left <= one.at) { one.done = true; one.left = left; hand.tap(one.does as 'parry'); }
      if (!one) { if (d > 2.4) hand.move.y = 0.9; else if (d < 1.2) hand.move.y = -0.6; }
      r.fight.tick(hand, look);
    }
  }
  console.info(`${all} blows, ${seen.size} different ones, ${wrong.length} wrong\n${wrong.join('\n')}`); expect(wrong).toEqual([]); expect(seen.size).toBeGreaterThan(20);
}, 110_000);
