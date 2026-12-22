// A bare floor with one man on it who does one thing, and a hero who knows what he is told he knows.
import type { FightSetup } from '../../src/combat/fight';
import type { BoxCol } from '../../src/core/physics';
import type { Attack } from '../../src/foes/data';
import type { Foe } from '../../src/foes/foe';
import type { Mind, OwnKind } from '../../src/foes/mind';
import { Moves, type Knows, type MoveEvent } from '../../src/moves/moves';
import { ring, type Ring } from '../combat/ring';

export const knowing = (...ids: string[]): Knows => ({ does: (id) => ids.includes(id) });

/** a blow like any other, to change */
export const BLOW: Attack = { id: 'blow', name: 'A blow', strike: 'arc', from: [0, 3.4], wind: 0.7, recover: 0.8, cd: 1.2, mul: 1, reach: 2.8, arc: 100, knock: 2 };
/** He stands where he is put, faces the hero, and strikes whenever he may. `mind`: anything he does besides */
export function man(attacks: Attack[], o: Partial<OwnKind> = {}, mind: Partial<Mind> = {}): OwnKind {
  return {
    id: 'man', family: 'gang', name: 'A man', zh: '人', levels: [1, 20], outline: '', asks: '', hp: 40, speed: 3, keep: 2, poise: 40, radius: 0.35, height: 1.75, attacks,
    mind: (f, b) => ({ dogged: true, fight: () => { b.face(f.fight.hero.pos, 8); for (const a of attacks) if (!a.chained && b.ask(a.id)) break; return true; }, ...mind }), ...o,
  } as OwnKind;
}
export type Ground = Ring & { m: Moves; did: string[]; told: MoveEvent[]; put(k: OwnKind, x: number, z: number): Foe; until(f: () => boolean, secs?: number): boolean; warned(f: Foe, left: number): boolean };
export async function ground(knows: Knows, o: Partial<FightSetup> & { boxes?: BoxCol[] } = {}): Promise<Ground> {
  const r = await ring({ level: 6, ...o }), m = new Moves(r.fight, knows), did: string[] = [], told: MoveEvent[] = [];
  r.fight.moves = m;
  m.on((e) => { told.push(e); if (e.type === 'did') did.push(e.id); });
  return Object.assign(r, {
    m, did, told,
    /** the hero stands at 0, 0 on the floor at y 50 and looks along -z */
    put(k: OwnKind, x: number, z: number) { const f = r.fight.spawn('cleaver_boy', r.fighter.level, { x, y: 50, z }, { own: k }); f.wake(); return f; },
    until: (f: () => boolean, secs = 6) => r.run(secs, f),
    /** runs on until his blow lands in so long */
    warned: (f: Foe, left: number) => r.run(8, () => !!f.act && !f.act.tell.struck && f.act.tell.strikeAt - r.fight.time <= left),
  });
}
