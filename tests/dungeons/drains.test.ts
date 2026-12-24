// The first room of the Drains: he gets everywhere on foot, the water takes along whoever stands in the channel and nobody else, and an ordinary player of
// its level beats both gangs with the water running.
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import type { Game } from '../../pages/one/types';
import { SpringCamera } from '../../src/actors/camera';
import { ORDINARY } from '../../src/combat/bot';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { card } from '../../src/districts/black-streets/card';
import { zone } from '../../src/districts/black-streets/zone';
import { FRONT, ground, LEVEL, MIDDLE } from '../../src/dungeons/drains';
import { air } from '../../src/dungeons/drains/air';
import { Flood, FLOOD, PACE } from '../../src/dungeons/drains/flood';
import { build, OVERHEAD, SPOTS } from '../../src/dungeons/drains/look';
import { BRIM, water } from '../../src/dungeons/drains/water';
import { BLOCKS, DEEP, DRY, GAPS, HALLS, HEAD, HIGH, OUT, SHORT, STAIR, TOP, v, WALL, wet, Z } from '../../src/dungeons/drains/where';
import { DRAINS } from '../../src/districts/the-drains/where';
import { GridNav } from '../../src/foes/nav';
import { open, type Bout } from '../../src/kit/bout';
import { SameLamps } from '../../src/look/light/same-lamps';
import { M } from '../../src/metrics';
import { Ring } from '../combat/ring';

const parts = build();
async function room(seed = 1, at = SPOTS.start.at) {
  const s = await open({ id: 'drains', level: LEVEL, yard: () => ({ solids: parts.ground.solids, spawn: v(at.x, at.y, at.z), facing: 0 }) } as unknown as Bout, seed), nav = new GridNav(s.place.phys, parts.box); return { s, nav };
}
const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

describe('the main drain', () => {
  it('has a way on foot to each post, to the hatch and into the side mouth, and past each gap', async () => {
    const { nav } = await room(), to = { ...Object.fromEntries(ground.camps.flatMap((c) => c.bands.flatMap((b, n) => b.map((f, i) => [`${c.id} ${n} ${i}`, f.at])))), mouth: SPOTS['find mouth'].at, west: v(-4, 0.05, GAPS[0].z1 + 1), east: v(4, 0.05, GAPS[1].z1 + 1) };
    for (const [name, p] of Object.entries(to)) { const end = nav.path(SPOTS.start.at, p)?.at(-1) as { x: number; y: number; z: number } | undefined; expect(end ? flat(end, p) < 1.2 && Math.abs(end.y - p.y) < 0.6 : null, name).toBe(true); }
  });
  it('is warned of, and takes along who stands in the channel, and nobody on a walkway, a step or in the mouth', () => {
    const f = new Flood(), low = v(0, DEEP, 20), dry = [v(3.6, 0.05, 20), v(0, 0.05, 39), SPOTS['find mouth'].at, SPOTS.start.at]; let warned = 0, took = false; const wetted: unknown[] = [];
    for (let t = 0; t < FLOOD.first + 5; t += M.tick) { f.tick(M.tick); if (f.warns > 0) warned += M.tick; took ||= f.takes(low); for (const p of dry) if (f.takes(p)) wetted.push(p); }
    expect(warned).toBeGreaterThan(FLOOD.warns - 0.2); expect(took).toBe(true); expect(wetted).toEqual([]); expect(wet(v(0, 0.05, 20))).toBe(false);
  });
  it('is seen from the walkways as a wave with a crest, and never runs over them', () => {
    const f = new Flood(); while (f.front === null) f.tick(M.tick); while (f.front !== null && f.front > 20) f.tick(M.tick); const z = f.front!, high = Array.from({ length: 60 }, (_, i) => f.over(z - 1 + i * 0.1));
    expect(DEEP + Math.max(...high)).toBeGreaterThan(0.9); expect(f.over(z - 1)).toBeLessThan(0.05); expect(f.over(z + 5)).toBeLessThan(-DEEP); expect(DEEP + BRIM).toBeLessThan(-0.05);
  });
  it('comes again and again, at the same pace', () => { const f = new Flood(), at: number[] = []; for (let t = 0; t < 60; t += M.tick) if (f.tick(M.tick)) at.push(t); expect(at.length).toBe(4); expect(at[2]! - at[1]!).toBeCloseTo(FLOOD.every, 0); });
  it('is won by an ordinary player of its level, with the water running', async () => {
    const out: string[] = []; let won = 0, swept = 0, n = 0;
    for (const c of ground.camps.filter((q) => q.id === FRONT || q.id === MIDDLE)) for (const [b, band] of c.bands.entries()) for (let seed = 1; seed <= 4; seed++) {
      n++; const { s, nav } = await room(seed, v(3.6, 0.05, c.mark.z - 8)), { fight } = s, r = new Ring(fight); fight.fighter.grow(LEVEL - 1, LEVEL - 1); if (!c.hard) fight.most = 0.22; fight.on((e) => { if (e.type === 'thrown') swept++; });
      const w = water({ fight, scene: { add() {}, remove() {} }, sound() {} } as unknown as Game); fight.dens.add({ id: 'd', name: 'x', level: c.level, box: c.box, nav, foes: band }); fight.dens.tick(); for (const f of fight.foes) f.wake();
      r.play(ORDINARY, seed, { hook: true, heavy: true, ranged: false }); let low = fight.fighter.hp; const ok = r.run(100, () => { w.tick!(M.tick); low = Math.min(low, fight.fighter.hp); return fight.fighter.down || !fight.foes.some((f) => f.alive && !f.yielded); }) && !fight.fighter.down; if (ok) won++;
      out.push(`${c.id} ${b} seed ${seed}: ${ok ? 'won' : fight.fighter.down ? 'down' : 'late'} ${fight.time.toFixed(0)} s, lowest ${Math.round((100 * low) / fight.fighter.maxHp)} %`);
    }
    if (process.env.SAYS) console.log(`${out.join('\n')}\nthrown ${swept}`); expect(won, out.join('\n')).toBeGreaterThanOrEqual(n - 2); expect(swept).toBeGreaterThan(n / 2);
  }, 120_000);
  it('is entered by an open hatch where the street says so, and nothing hidden up there is in reach', () => {
    const hatch = card.spots.hatch!.at, head = DRAINS.from(hatch); expect(Math.abs(head.x)).toBeLessThan(1); expect(Math.abs(head.z - HEAD)).toBeLessThan(2.5); expect(head.y).toBeCloseTo(TOP, 0);
    for (const h of zone.finds!.hidden) expect(flat(h.on!.at, hatch), h.id).toBeGreaterThan(1.5);
  });
  it('lets the chief flood his own hall: the lamps wake first, whoever stands on a block keeps dry, and he is no better off than the others', () => {
    const f = new Flood(HALLS, PACE.hall); for (let t = 0; t < 20; t += M.tick) f.tick(M.tick); expect(f.front).toBe(null); expect(f.goes()).toBe(true); expect(f.goes()).toBe(false); let warned = 0, took = false, dry = true;
    for (let t = 0; t < 6; t += M.tick) { f.tick(M.tick); if (f.warns > 0) warned += M.tick; took ||= f.takes(v(4, DEEP, 0)); for (const [x, z] of BLOCKS) if (f.takes(v(-(x - 23), DRY, -(z - 22)))) dry = false; } expect([warned > 2, took, dry]).toEqual([true, true, true]);
  });
  it('keeps the same lights from the first picture on, whoever comes and goes: one that is switched away, and nothing lit is drawn for seconds', () => {
    const scene = new THREE.Scene(), foes: unknown[] = [], game = { scene, fight: { foes, hero: { pos: v(0, 0, 0) } }, camera: new THREE.PerspectiveCamera(), hero: { pos: v(0, 0, 0) }, sound() {} } as unknown as Game, all = [air(game, ['a', 'b']), water(game)], lamps = new SameLamps(() => {});
    const looks = (): number => { for (const x of all) x.draw!(1 / 60); const lit: THREE.Light[] = []; scene.traverseVisible((o) => { if ((o as THREE.Light).isLight) lit.push(o as THREE.Light); }); lamps.look(lit); return lit.filter((l) => l.intensity > 0).length; };
    expect(looks()).toBe(0); const man = { den: 'a', alive: true, facing: 0, pos: v(1, 0, 9) }; foes.push(man); expect(looks()).toBe(1); man.alive = false; looks(); foes.length = 0; expect(looks()).toBe(0); expect(lamps.changes).toEqual([]);
  });
  it('keeps the lens inside with his back to any wall, whichever way he looks, and out of the ribs under the roof', async () => {
    const phys = await Physics.create(), place = new Place(phys, { solids: parts.ground.solids, veils: parts.lens ?? [], anchors: [], updrafts: [], labels: [], spawn: SPOTS.start.at }), out: string[] = []; expect(place).toBeTruthy(); expect(OVERHEAD.length).toBeGreaterThan(10);
    for (const aspect of [1.6, 0.46]) for (const [x, z] of [[-4.6, -4.6], [4.6, -4.6], [0, -4.6], [-4.6, -2], [4.6, 0], [-4.6, 9], [4.6, 15], [-4.6, 22], [4.6, 33], [0, 40.6], [-4.6, 40.6], [4.6, 40.6]] as const) for (const pitch of [-0.9, -0.3, 0.2]) for (let k = 0; k < 8; k++) {
      const cam = new SpringCamera(phys), yaw = (k * Math.PI) / 4; for (let i = 0; i < 30; i++) { cam.yaw = yaw; cam.pitch = pitch; cam.update(1 / 30, v(x, 0.05, z), aspect); }
      const { x: a, y: b, z: c } = cam.eye; const by = (w: { a: number; b: number; high: number }, q: number): boolean => q > w.a && q < w.b && b < w.high, door = (c < Z.back && by({ a: -STAIR.half, b: STAIR.half, high: 6 }, a)) || (c > Z.end && by(OUT, a)) || (a > WALL && by(SHORT, c)); if (!door && (Math.abs(a) > WALL || c < Z.back || c > Z.end || b > HIGH) || OVERHEAD.some((o) => Math.abs(a - o.x) < o.hx && Math.abs(b - o.y) < o.hy && Math.abs(c - o.z) < o.hz)) out.push(`${aspect}: he at ${x} ${z}, yaw ${yaw.toFixed(1)}, pitch ${pitch}: ${a.toFixed(1)} ${b.toFixed(1)} ${c.toFixed(1)}`);
    } expect(out).toEqual([]);
  }, 120_000);
  it('runs nowhere else', () => { expect(wet(v(0, DEEP, Z.drain - 1))).toBe(false); });
});
