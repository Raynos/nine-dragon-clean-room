// Whom he fights, top middle: level, name, rank, health, the stagger bar under it, and the blow that is coming, as it fills up. Somebody with a
// name of his own has the wide bar, with a notch where he changes.
import type { FightEvent } from '../../combat/events';
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import type { Attack } from '../../foes/data';
import type { MoveLayer } from '../../moves/layer';
import { STOP } from '../../moves/arts/stop';
import { Moves } from '../../moves/moves';
import type { Foe } from '../../foes/foe';
import people from '../../../story/people.json';
import { portrait } from '../../talk/book';
import { h, Meter, put, say } from './dom';

/** somebody of the story, by the name he fights under: he has a face there */
const FACES: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(people as Record<string, { name: string; portrait?: string }>).filter(([, p]) => p.portrait).map(([id, p]) => [p.name.toLowerCase(), id]));
export const faceNamed = (name: string): string | null => { const n = name.toLowerCase(), id = !n ? undefined : FACES[n] ?? Object.entries(FACES).find(([name]) => name.split(' ').at(-1) === n)?.[1]; return id ? portrait(id) : null; };
export const faceOf = (f: Foe): string | null => faceNamed(f.name);
/** he is still in the fight: not down, not given up, not hanging on his line for good */
export const fights = (f: Foe): boolean => f.alive && !f.gone && !f.staged && !f.yielded && !(f.line?.held && !f.line.climbs);
/** health that is only there so that no blow ends the fight (Zhen's in the first duel): it is no number to show, and no bar */
export const endless = (f: Foe): boolean => f.maxHp >= 1e6;
/** he may see where that one is. (One who is `hidden` has to be found: no name, no dot, no arrow; the frame on top stays) */
export const known = (f: Foe): boolean => !(f as { hidden?: boolean }).hidden;
export const named = (f: Foe): boolean => !!f.boss || f.warden || faceOf(f) !== null;
/** how hard it is for him: grey, green, white, orange, red */
/** so far above him (levels) that a skull stands beside the number: who comes at level 8 to where they are 19 has to see it before he strikes */ const SKULL = 5;
export const skull = (foe: number, his: number): boolean => foe - his >= SKULL;
export const threat = (foe: number, his: number): string => { const d = foe - his; return d <= -4 ? 'grey' : d <= -2 ? 'green' : d < 2 ? 'even' : d < 4 ? 'hard' : 'deadly'; };
/** What a stroke is, and what he does against it, as the fight has it (combat/fighter.ts): nothing heavy can be parried, what is low passes under a
 *  jump, `inside` does not touch who stands close, a taut line can be cut. A feint looks like the blow it pretends to be */
export function advice(a: Attack): readonly [what: string, does: string] {
  if (a.strike === 'call') return ['Calls for help', '']; if (a.strike === 'smoke') return ['Smoke', '']; if (a.strike === 'mark') return ['Marks you', 'get out of sight'];
  if (a.sever) return ['A taut line', 'cut it']; if (a.low) return [a.heavy ? 'Heavy sweep' : 'Low sweep', a.heavy ? 'jump' : 'jump or parry'];
  if (a.heavy && a.inside) return ['Heavy blow', 'dodge or step in close'];
  if (a.heavy) return a.strike === 'shot' ? ['Heavy shot', 'dodge'] : ['Heavy blow', a.ground || a.strike === 'ring' || a.strike === 'leap' ? 'get clear' : 'dodge'];
  return a.strike === 'shot' ? ['Shot', 'parry or dodge'] : a.strike === 'pull' ? ['Hook', 'parry or dodge'] : a.ground || a.strike === 'ring' || a.strike === 'leap' ? ['Blow', 'parry or get clear'] : ['Blow', 'parry'];
}
export type Answer = 'parry' | 'hold' | 'dodge' | 'jump' | 'clear' | 'hide' | 'cut' | 'watch';
const WORDS: readonly (readonly [begins: string, is: Answer, word: string])[] = [['parry', 'parry', 'Parry'], ['hold', 'hold', 'Hold'], ['dodge', 'dodge', 'Dodge'], ['jump', 'jump', 'Jump'], ['get clear', 'clear', 'Get clear'], ['get out', 'hide', 'Hide'], ['cut', 'cut', 'Cut it']];
/** a stroke that has an answer of its own, by its id: under the run of the man with the shield one slides, as Zhen says on that stair */
const OWN: Readonly<Record<string, readonly [Answer, string]>> = { ram: ['dodge', 'Slide'] };
/** Kept on his spot (kit/stand.ts, `fence`): no dodge and no jump there, but his blade meets blows as ever. Undefined: nobody keeps him */
const fenced = (fight: Fight): MoveLayer | null | undefined => (fight.moves as { fences?: MoveLayer | null } | null)?.fences;
/** what still helps there: the parry, and against a heavy blow the blade held up, if he has learned that (moves/arts/stop.ts) */
const kept = (by: MoveLayer | null, f: Foe, a: Attack): readonly [Answer, string] => {
  const plain = !a.ground && a.strike !== 'ring' && a.strike !== 'leap' && a.strike !== 'mark' && !(a as { unseen?: boolean }).unseen; if (!plain || (by && !(by instanceof Moves))) return ['watch', a.name]; if (!a.heavy) return ['parry', 'Parry'];
  return by?.knows.does('stop') && ((a.strike !== 'dash' && !f.kind.heavy) || by.knows.does('sink')) ? ['hold', 'Hold'] : ['watch', a.name];
};
/** for the sign over his head: the one surest thing to do, in a word. What is written on the blow (`does`) goes before all else. Under a scene's own rules (as below) only the stroke's name. Null: it is no blow */
export const answer = (fight: Fight, a: Attack, f: Foe): readonly [Answer, string] | null => { if (a.does) { const it = WORDS.find(([, is]) => is === a.does)!; return [it[1], it[2]]; } const by = fenced(fight); if (by !== undefined && advice(a)[1]) return kept(by, f, a); if (OWN[a.id]) return OWN[a.id]!; const does = advice(a)[1]; if (!does) return null; if (fight.moves && !(fight.moves instanceof Moves)) return ['watch', a.name]; const it = WORDS.find(([w]) => does.startsWith(w)); return it ? [it[1], it[2]] : null; };
/** He is to hold his blade up, and has not the breath for it: the blow would go through (moves/arts/stop.ts) */
export const breathless = (fight: Fight, is: Answer, a: Attack): boolean => is === 'hold' && fight.hero.stamina < (a.strike === 'shot' ? STOP.shot : a.heavy ? STOP.heavy : STOP.plain);
/** one hold stops one blow, until he has learned to keep it up: he has to let go and press again */
export const holdsOnce = (fight: Fight): boolean => { const by = fenced(fight) ?? fight.moves; return !(by instanceof Moves && by.knows.does('draw')); };
/** Press now: so long (s) before the blow, however long the warning was. Whoever presses 0.2 to 0.4 s after he sees it parries, and jumps in time */
const NOW = 0.42;
export const pressNow = ({ time }: Fight, { act }: Foe): boolean => !!act && !act.tell.done && act.tell.strikeAt - time <= NOW;
/** how far he is with his stroke, 0 to 1: at 1 it lands */
export const comesIn = ({ time }: Fight, { act }: Foe): number => (act && !act.tell.done ? Math.max(0, Math.min(1, (time - act.tell.t0) / Math.max(0.05, act.tell.strikeAt - act.tell.t0))) : 0);
const CROWN = '<svg viewBox="0 0 18 16" style="display:block"><path d="M2 14 1.4 4.6 5.4 8.4 9 2l3.6 6.4 4-3.8L16 14z" fill="#ffd76a" stroke="#0b0809"/></svg>';
const RANK = { common: '', elite: 'Elite', rare: 'Rare', boss: 'Boss' } as const;
/** s the last one he hit stays up there, and how near somebody has to be to come up by himself (m) */
const HOLDS = 5, NEAR = 14;

export class Target {
  readonly root = h('section', 'mmo-target'); foe: Foe | null = null;
  /** a district's head has one before his name, as on the maps */ private readonly crown = h('i');
  private readonly face = h('span', 'mmo-target-face'); private readonly level = h('b', 'mmo-level'); private readonly name = h('strong'); private readonly rank = h('small'); private readonly hp = new Meter('foe'); private readonly stagger = h('div', 'mmo-stagger', h('i')); private readonly cast = h('div', 'mmo-cast', h('i'), h('span')); private readonly notches = h('div', 'mmo-notches');
  private left = 0; private of: Foe | null = null; private meterOf: Foe | null = null;
  constructor() { this.hp.root.append(this.notches); this.root.append(this.face, this.level, h('div', 'mmo-target-names', this.crown, this.name, this.rank), this.hp.root, this.stagger, this.cast); this.root.hidden = true; this.crown.innerHTML = CROWN; Object.assign(this.crown.style, { flex: 'none', width: '18px', marginRight: '-2px' }); }
  clear(): void { this.foe = null; this.left = 0; }
  hears(e: FightEvent): void {
    if (e.type === 'hit' && !e.hit.foe.staged) { /* (`staged`: a thing he strikes, such as a pipe, is nobody he fights) */ this.foe = e.hit.foe; this.left = HOLDS; } else if (e.type === 'parry' && e.near && e.tell.foe.alive) { this.foe = e.tell.foe; this.left = HOLDS; }
  }
  draw(dt: number, fight: Fight, him: Vec): void {
    this.left -= dt; const far = (f: Foe): number => Math.hypot(f.pos.x - him.x, f.pos.y - him.y, f.pos.z - him.z), men = fight.foes.filter((f) => f.awake && fights(f) && far(f) < 40), boss = men.find(named);
    // (one with a name stays up there whoever else is hit; a dead one for a moment, to see the bar run out)
    const kept = this.foe && fight.foes.includes(this.foe) && (fights(this.foe) ? this.left > 0 : this.left > HOLDS - 0.7) ? this.foe : null;
    const f = boss ?? kept ?? fight.fighter.finish ?? men.filter((m) => far(m) < NEAR).sort((a, b) => far(a) - far(b))[0] ?? null; this.root.hidden = !f; if (!f) { this.of = null; return; }
    if (f !== this.of) {
      this.of = f; const big = named(f), face = faceOf(f); this.root.className = `mmo-target ${big ? 'boss' : ''} ${f.rank}`; this.crown.hidden = !f.warden; this.face.hidden = !face; this.face.style.backgroundImage = face ? `url("${face}")` : '';
      this.notches.replaceChildren(...(f.boss?.parts.slice(1) ?? []).map((p) => { const n = h('i'); n.style.left = `${100 * p.at}%`; return n; })); if (this.meterOf !== f) { this.meterOf = f; this.hp.root.hidden = endless(f); this.hp.set(f.maxHp, f.maxHp, 0); }
    }
    const act = f.act, open = f.broken, k = comesIn(fight, f);
    say(this.level, String(f.level)); this.level.dataset.is = threat(f.level, fight.fighter.level); this.level.classList.toggle('skull', skull(f.level, fight.fighter.level)); say(this.name, f.name); say(this.rank, f.boss?.under ?? (f.warden ? 'Warden' : endless(f) ? '' : RANK[f.rank])); this.hp.set(f.hp, f.maxHp, dt);
    put(this.stagger.firstElementChild as HTMLElement, 'transform', `scaleX(${f.stagger.toFixed(3)})`); this.root.classList.toggle('broken', open);
    this.cast.classList.toggle('on', open || (named(f) && !!act && !act.tell.done)); put(this.cast.firstElementChild as HTMLElement, 'transform', `scaleX(${open ? 0 : k.toFixed(3)})`); say(this.cast.lastElementChild as HTMLElement, open ? 'Staggered' : act ? act.a.name : ''); this.cast.classList.toggle('heavy', !open && !!act?.a.heavy);
  }
}
