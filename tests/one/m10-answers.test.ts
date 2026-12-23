// What the sign over a boss tells him to do (`does` on the blow) has to be true. The sign lights 0.42 s before the blow; whoever presses a quarter of a
// second after that has 0.17 s left. Every blow of Master Lo's and of Zhen's third fight, answered so and in no other way.
import { expect, it } from 'vitest';
import { Hand } from '../../src/combat/bot';
import type { Attack } from '../../src/foes/data';
import type { Foe } from '../../src/foes/foe';
import type { Fight } from '../../src/combat/fight';
import { WAYS, zhenOneHand } from '../../src/duel/zhen';
import { block } from '../../src/kit/grey';
import { open, type Bout } from '../../src/kit/bout';
import { M } from '../../src/metrics';
import { LoFight } from '../../src/one/m10/lo';
import { ring } from '../combat/ring';

const LEFT = 0.42 - 0.25, V = (x: number, z: number) => ({ x, y: 0, z });
type Tally = Record<string, { seen: number; hurt: number; says: string }>;
/** he stands where he is, looks at her, and presses only what the sign says, and only then. What each blow did to him, by its id and its answer */
function answers(fight: Fight, foe: () => Foe, hand: Hand, look: { yaw: number; pitch: number }, step: () => void, secs: number, tally: Tally): void {
  const acts = new Map<object, string>(); let pressed: object | null = null, side = 0;
  const off = { on: true }; fight.on((e) => { if (!off.on) return; if (e.type === 'hurt' && e.tell.foe === foe()) { const k = acts.get(e.tell); if (k) tally[k].hurt++; } });
  for (let t = 0; t < secs; t += M.tick) {
    const f = foe(), h = fight.hero.pos, a = f.act; fight.fighter.hp = fight.fighter.maxHp; look.yaw = Math.atan2(h.x - f.pos.x, h.z - f.pos.z); if ((side -= M.tick) <= 0) hand.move.x = 0;
    if (a && !a.tell.struck) {
      const does = (a.a as Attack).does; if (does && !acts.has(a.tell)) { const k = `${a.a.id} ${does}`; acts.set(a.tell, k); (tally[k] ??= { seen: 0, hurt: 0, says: does }).seen++; }
      if (does && pressed !== a.tell && a.tell.strikeAt - fight.time <= LEFT) { pressed = a.tell; if (does === 'dodge') { hand.move.x = 1; side = 0.25; } hand.tap(does === 'dodge' ? 'dodge' : 'parry'); }
    }
    step();
  }
  off.on = false;
}
const room = { id: 'lo', level: 10, yard: () => ({ solids: [block(-9, 9, -1, 0, -9, 9, 'floor')], spawn: { x: 0, y: 0, z: 3 }, facing: Math.PI }) } as unknown as Bout;
const WHERE = { at: V(0, -1.5), rack: V(0, -6.2), trough: V(-3.6, -5.6), wall: V(3.4, -6.4), half: 0.97, plates: [V(8, 8)] };

it("tells the truth about Master Lo's blows", async () => {
  const tally: Tally = {};
  for (const stage of [1, 2, 3]) for (const seed of [1, 2]) {
    const s = await open(room, seed), hand = new Hand(), look = { yaw: 0, pitch: 0 }, w = new LoFight(s.fight, WHERE); if (stage > 1) w.breaks(); if (stage > 2) w.takes();
    answers(s.fight, () => w.foe, hand, look, () => { hand.now += M.tick; if (stage === 1) w.mind.look.iron = w.mind.look.iron === 'soft' ? 'dull' : w.mind.look.iron; s.fight.tick(hand, look); w.tick(); }, stage === 2 ? 90 : 25, tally); w.stop();
  }
  console.log(JSON.stringify(tally)); for (const id of ['one', 'two', 'three', 'black', 'flick', 'push']) expect(Object.keys(tally).some((k) => k.startsWith(id)), id).toBe(true);
  for (const [k, { seen, hurt }] of Object.entries(tally)) expect(hurt / seen, k).toBeLessThan(0.11);
});
it('never carries her through a man who stands still', async () => {
  for (const stage of [1, 2, 3]) for (const seed of [1, 2]) {
    const s = await open(room, seed), hand = new Hand(), look = { yaw: 0, pitch: 0 }, w = new LoFight(s.fight, WHERE); if (stage > 1) w.breaks(); if (stage > 2) w.takes(); let least = 9; const blows = new Set<string>();
    for (let t = 0; t < 25; t += M.tick) { const h = s.hero.pos, f = w.foe; s.fight.fighter.hp = s.fight.fighter.maxHp; look.yaw = Math.atan2(h.x - f.pos.x, h.z - f.pos.z); hand.now += M.tick; s.fight.tick(hand, look); w.tick(); if (f.act) { blows.add(f.act.a.id); least = Math.min(least, Math.hypot(h.x - f.pos.x, h.z - f.pos.z)); } }
    expect(blows.size, `part ${stage}`).toBeGreaterThan(0); expect(least, `part ${stage}, ${[...blows]}`).toBeGreaterThan(2 * M.bodyRadius); w.stop();
  }
});
it('says nothing about bright iron: that is folded', async () => {
  const s = await open(room, 1), w = new LoFight(s.fight, WHERE), { attacks } = w.foe as unknown as { attacks: Attack[] }, blow = attacks.find((a) => a.id === 'one')!; w.mind.look.iron = 'soft'; expect(blow.does).toBe(undefined); w.mind.look.iron = 'dull'; expect(blow.does).toBe('parry'); expect(attacks.find((a) => a.id === 'edge')!.does).toBe(undefined); w.stop();
});
it("tells the truth about Zhen's blows in her third fight", async () => {
  const tally: Tally = {};
  for (const id of ['wall', 'comes', 'last'] as const) for (const seed of [1, 2]) {
    const { fight, hero } = await ring({ seed }), hand = new Hand(), look = { yaw: 0, pitch: 0 }, y = 50 + M.bodySkin, foe = fight.spawn('cleaver_boy', 10, { x: 0, y, z: 0 }, { own: zhenOneHand(WAYS[id]), facing: 0 }); foe.wake(); hero.teleport({ x: 0, y, z: 2.4 }, Math.PI);
    let off = 0; answers(fight, () => foe, hand, look, () => { hand.now += M.tick; fight.tick(hand, look); off = foe.act ? 0 : off + M.tick; if (id === 'comes' && off > 0.5) { off = 0; hero.teleport({ x: foe.pos.x + Math.sin(foe.facing) * 3.5, y, z: foe.pos.z + Math.cos(foe.facing) * 3.5 }, foe.facing + Math.PI); } }, 30, tally);
  }
  console.log(JSON.stringify(tally)); for (const id of ['across', 'back', 'long']) expect(Object.keys(tally).some((k) => k.startsWith(id)), id).toBe(true); for (const [k, { seen, hurt }] of Object.entries(tally)) expect(hurt / seen, k).toBeLessThan(0.11);
});
