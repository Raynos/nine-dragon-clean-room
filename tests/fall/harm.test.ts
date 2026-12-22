// What a fall does to people, and what a save keeps of it (B10b).
import { describe, expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Asker, Court, type Ask } from '../../src/fall/asker';
import { LIMITS } from '../../src/fall/collapse';
import { Falls } from '../../src/fall/falls';
import { blow, Harm, Riders, struck, type Ending, type Him } from '../../src/fall/harm';
import { pack, unpack } from '../../src/fall/keep';
import type { Graph } from '../../src/fall/graph';
import { compile } from '../../src/plan/compile';
import { five } from '../../src/plan/five';

const DT = 1 / 60, door = (): { g: Graph; floor: number; foot: number[] } => { const p = five['Red Door'](), floor = p.ground(173, 39), g = compile({ ...p, ground: () => floor }).graph; return { g, floor, foot: g.pieces.flatMap((q, i) => q.kind === 'bay' && q.s === 0 ? [i] : []) }; };
/** the Red Door block, ready to be hit, with the thread's half worked by hand, a round a tick */
const place = async (kept?: string): Promise<{ falls: Falls; phys: Physics; step: (n: number, each?: () => void) => void; g: Graph; foot: number[]; floor: number; mail: Ask[] }> => {
  const { g, floor, foot } = door(), phys = await Physics.create(); phys.addStatic([{ x: 173, y: floor - 5, z: 39, hx: 300, hy: 5, hz: 300 }]); const mail: Ask[] = [], asker = new Asker((q) => mail.push(q)), court = new Court((a) => asker.hear(a), () => 0), falls = new Falls(phys, asker, LIMITS.laptop); falls.add('b', { graph: g }, kept);
  return { falls, phys, g, foot, floor, mail, step: (n, each = () => {}) => { for (let i = 0; i < n; i++) { while (mail.length) court.ask(mail.shift()!); court.step(); falls.tick(DT); each(); phys.step(); } } };
};
const man = (x: number, y: number, z: number) => ({ feet: { x, y, z }, radius: .35, tall: 1.8 });

describe('standing under a fall', () => {
  it('hurts: a heavy thing from high up kills, from low down it hurts, a crumb hardly does', () => { expect(blow(25, .97)).toBeGreaterThan(.9); const low = blow(8, .97); expect(low).toBeGreaterThan(.2); expect(low).toBeLessThan(.6); expect(blow(8, .05)).toBeLessThan(.05); });
  it('the Red Door block comes down on somebody at its foot, and passes by one who stands far off', async () => {
    const { falls, step, foot, floor, g } = await place(), harm = new Harm(falls.collapse), p = g.pieces[foot[0]], under = man(p.x, floor, p.z), far = man(p.x + 90, floor, p.z); let hurt = 0, off = 0; step(10); falls.lose('b', foot);
    step(180, () => { harm.tick(DT); hurt += harm.on('under', under, DT)?.hurt ?? 0; off += harm.on('far', far, DT)?.hurt ?? 0; }); expect(hurt).toBeGreaterThan(.5); expect(off).toBe(0);
  });
  it('the hero is one of them: he loses health, and dies of it once', async () => {
    const { falls, step, foot, floor, g } = await place(), harm = new Harm(falls.collapse), p = g.pieces[foot[0]], one = (x: number): Him & { deaths: number; st: string } => ({ pos: { x, y: floor, z: p.z }, vital: { hp: 100, max: 100 }, st: 'move', deaths: 0, die() { this.deaths++; this.st = 'dead'; } }), under = one(p.x), off = one(p.x + 90); step(10); falls.lose('b', foot);
    step(180, () => { harm.tick(DT); struck(under, harm, DT); struck(off, harm, DT); }); expect(under.vital.hp).toBe(0); expect(under.deaths).toBe(1); expect(off.vital.hp).toBe(100); expect(off.deaths).toBe(0);
  });
  it('he does not die twice in one place: for a while after he stands again nothing falling hurts him', async () => {
    const { falls, step, foot, floor, g } = await place(), harm = new Harm(falls.collapse), p = g.pieces[foot[0]], him = { pos: { x: p.x, y: floor, z: p.z }, vital: { hp: 100, max: 100 }, st: 'move', deaths: 0, die() { this.deaths++; this.st = 'dead'; } }; let up = 0, soon = 0; step(10); falls.lose('b', foot);
    step(300, () => { harm.tick(DT); if (him.st === 'dead' && ++up > 30) { him.st = 'move'; him.vital.hp = 50; up = 0; soon = 170; } const was = him.vital.hp; struck(him, harm, DT); if (soon-- > 0) expect(him.vital.hp).toBe(was); }); expect(him.deaths).toBeGreaterThan(0);
  });
  it('not while it stands, and not from rubble that lies still', async () => {
    const { falls, step, foot, floor, g } = await place(), harm = new Harm(falls.collapse), p = g.pieces[foot[0]], who = man(p.x, floor + 1, p.z); let hurt = 0; step(60, () => { harm.tick(DT); hurt += harm.on('a', who, DT)?.hurt ?? 0; }); expect(hurt).toBe(0);
    falls.lose('b', foot); step(60 * 40); expect(falls.collapse.busy).toBe(false); step(60, () => { harm.tick(DT); hurt += harm.on('a', who, DT)?.hurt ?? 0; }); expect(hurt).toBe(0);
  });
});

describe('people in a building that falls', () => {
  it('go down with their floor, every one of them has an ending, and nobody is left in the air', async () => {
    const { falls, phys, step, foot, floor, g } = await place(), riders = new Riders(falls.collapse), ends: Ending[] = []; riders.onEnd = (e) => ends.push(e); step(5); const on = g.pieces.flatMap((q, i) => q.kind === 'bay' && q.s > 0 && i % 3 === 0 ? [i] : []);
    for (const i of on) { const q = g.pieces[i]; expect(riders.add(`p${i}`, 'b', { x: q.x + .6, y: q.y - q.hy + .1, z: q.z + .4 })).toBe(true); } expect(riders.add('nobody', 'b', { x: 0, y: 0, z: 0 })).toBe(false);
    const top = on.at(-1)!, start = riders.where(`p${top}`)!.at.y; step(30, () => riders.tick(DT)); expect(ends).toHaveLength(0); expect(riders.where(`p${top}`)!.falling).toBe(false); falls.lose('b', foot); step(24, () => riders.tick(DT)); const now = riders.where(`p${top}`); expect(now?.falling).toBe(true); expect(now!.at.y).toBeLessThan(start); step(60 * 40, () => riders.tick(DT));
    expect(ends.map((e) => e.id).sort()).toEqual(on.map((i) => `p${i}`).sort()); const n = (h: string): number => ends.filter((e) => e.how === h).length; console.log(`${on.length} people: ${n('clean')} unhurt, ${n('hurt')} hurt, ${n('dead')} dead`); expect(n('hurt') + n('dead')).toBeGreaterThan(on.length / 2);
    phys.step(); for (const e of ends) { expect(e.at.y).toBeGreaterThan(floor - .5); expect(e.at.y).toBeLessThan(start + 2); }
  });
});

describe('what a save keeps', () => {
  it('one bit a block', () => { const gone = Uint8Array.from({ length: 3541 }, (_, i) => i % 7 === 0 || i > 3500 ? 1 : 0), s = pack(gone); expect(s.length).toBeLessThan(3541 / 6 + 12); expect(unpack(s, 3541)).toEqual([...gone.keys()].filter((i) => gone[i])); expect(pack(new Uint8Array(50))).toBe(''); });
  it('and nothing else is believed: another building, half a save, no save', () => { const s = pack(Uint8Array.of(1, 0, 1)); expect(unpack(s, 4)).toBeNull(); expect(unpack(s.slice(0, -3), 3)).toBeNull(); for (const x of [undefined, null, 7, '', '3:', '3:?!', {}]) expect(unpack(x, 3)).toBeNull(); });
  it('put back it stands as it was left, solid where it stood and open where it fell, and nothing more comes down by itself', async () => {
    const a = await place(), mid = a.g.pieces.flatMap((q, i) => q.kind === 'bay' && q.s < 2 && q.x < 168 && q.z < 36 ? [i] : []); a.step(5); a.falls.lose('b', mid); a.step(4); const early = unpack(a.falls.keep('b'), a.g.pieces.length)!; a.step(60 * 30); const kept = a.falls.keep('b'), gone = unpack(kept, a.g.pieces.length)!; expect(gone.length).toBeGreaterThan(mid.length); expect(gone.length).toBeLessThan(a.g.pieces.length); for (const i of mid) expect(early).toContain(i);
    const b = await place(kept); b.step(120); expect(b.falls.keep('b')).toBe(kept); expect(b.falls.collapse.loose.length + b.falls.collapse.rubble.length).toBe(0); const solid = (i: number): boolean => { const q = b.g.pieces[i]; return !!b.phys.cast(q.x, q.y + q.hy - .05, q.z, 0, -1, 0, .1); }; for (const i of gone) expect(solid(i)).toBe(false); expect(b.g.pieces.every((q, i) => q.kind !== 'bay' || gone.includes(i) || solid(i))).toBe(true);
    // and it can be hit again
    b.falls.lose('b', b.foot); b.step(60 * 30); expect(unpack(b.falls.keep('b'), b.g.pieces.length)!.length).toBeGreaterThan(gone.length);
  });
});
