// Zhen at the gate, the third time. In the yard and on the way to it, before the fight, across the pump, and in the three parts of the fight itself
// (rules: src/duel/zhen.ts, WAYS.wall, comes and last). One body for all of it.
import { learn, LOCK } from '../../duel/clips';
import * as THREE from 'three/webgpu';
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { angDiff } from '../../core/rng';
import { OneOnOne } from '../../duel/one';
import type { DuelEvent, OneHand } from '../../duel/zhen';
import { create, type Hero } from '../../hero/hero';
import type { HeroState } from '../../hero/state';
import { Moves } from '../../moves/moves';
import type { Todo } from '../../mmo/page';
import { herBody } from '../m6/her';
import { ZHEN } from '../../duel/body';
import { Worn } from '../../faces/worn';
import { flat, once, shot } from '../m2/talks';
import { YARD } from './gate';
import { GATE_YARD as HERE, cityOf } from './where';
import { cutOn, Shown } from './shown';
import { talkOf, type Talks } from './staged';
import { PastHer } from './tip';
import { Works } from './works';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), DT = 1 / 60;
/** what he has been taught, and works on her */
const KNOWS = ['stop', 'listen', 'slide', 'wrap', 'false-cut', 'break'];
/** her finished body, made once for this place before anybody sees it */
const bodies = new WeakMap<Game, Hero>(), cuts = new WeakMap<Game, (on: boolean) => void>();
/** her left cheek: whole, or cut, as it is from the last part of the fight on */
export const cheekOf = (game: Game, cut: boolean): void => cuts.get(game)?.(cut);
/** her robe under a noon sky: the same plum, dyed darker, or the daylight makes it pink */
async function atNoon(): Promise<Hero> { const { outfit } = ZHEN, b = create(ZHEN.params, ZHEN.seed, 'hero', { outfit: { ...outfit, coat: { ...outfit!.coat!, col: [0.03, 0.0045, 0.0085], trim: [0.24, 0.23, 0.22] } } }); await Worn.on(b, 'zhen').catch((e: unknown) => { console.warn('Zhen has no finished head:', e); }); return b; }
/** she is in two places of one story, one after the other: the same body, and it hangs where she stands */
export const lends = (from: Game, to: Game): void => { const b = bodies.get(from); if (b) bodies.set(to, b); };
export async function herself(game: Game): Promise<void> { if (typeof document !== 'undefined' && !bodies.has(game)) { const b = game.id === 'gate' ? await atNoon() : await herBody(); b.group.visible = false; game.scene.add(b.group); game.light.edge?.on(b.group); bodies.set(game, b); learn(); cuts.set(game, cutOn(b)); } }
export const works = once((game: Game) => { const w = new Works(game); game.extras.add(w); return w; });

/** two blades that hold each other, his and hers in the same time `t` (s). Whoever goes while they hold has it as his stance, or his feet slide */
export const locks = (t: number, walks = false, who: 'locked' | 'zhen_locked' = 'locked'): Pick<HeroState, 'action' | 'clip' | 'stance'> => (walks ? { action: null, clip: null, stance: who } : { action: null, clip: { name: who, u: 1 + (t / LOCK.round) % 1 }, stance: null });

/** she stands or walks, her sword in her hand and its point low, and looks at whom she talks to */
export class Stands implements Talks {
  readonly pos: Vec; looks: (() => Vec | null) | null = null; speaks: (() => boolean) | null = null; to: Vec | null = null; private readonly st: HeroState; readonly body: Hero | undefined; t = 0; /** m/s */ pace = 1.9; /** her sword lies somewhere else */ bare = false; /** it is in its sheath */ sheathed = false; /** on one knee */ kneels = false; /** her blade is locked in his, and she walks so many m/s with it */ locked: number | null = null; private down = 0;
  constructor(private readonly game: Game, at: Vec, public facing = 0) { this.pos = { ...at }; this.st = { pos: { ...at }, facing, vel: V(0, 0, 0), grounded: true, mode: 'move', armed: true, tied: true }; this.body = bodies.get(game); if (this.body) { const { group } = this.body; if (group.parent !== game.scene) game.scene.add(group); group.visible = true; } game.extras.add(this); }
  tick(): void {
    const { pos, to, st } = this; this.t += DT; const d = to ? flat(pos, to) : 0, look = this.looks?.(), want = to && d > 0.05 ? Math.atan2(to.x - pos.x, to.z - pos.z) : look ? Math.atan2(look.x - pos.x, look.z - pos.z) : this.facing; if (to && d > 0.05) { const by = Math.min(d, this.pace * DT); st.vel = V(((to.x - pos.x) / d) * this.pace, 0, ((to.z - pos.z) / d) * this.pace); pos.x += ((to.x - pos.x) / d) * by; pos.z += ((to.z - pos.z) / d) * by; } else st.vel = V(0, 0, 0);
    const off = angDiff(this.facing, want); this.facing += Math.sign(off) * Math.min(Math.abs(off), 5 * DT);
  }
  draw(dt: number): void { const { st, pos } = this; Object.assign(st.pos, pos); st.facing = this.facing; const at = this.looks?.(); st.lookAt = at ? { x: at.x, y: at.y + 1.5, z: at.z } : null; st.speak = this.speaks?.() ? 1 : 0; st.armed = !this.bare && !this.sheathed; this.down = this.kneels ? this.down + dt : 0; st.mode = this.kneels ? 'down' : 'move'; st.down = this.kneels ? { t: Math.min(1, this.down * 3), knee: true } : null; st.action = null; st.clip = null; st.stance = null; if (this.locked !== null) Object.assign(st, locks(this.t, this.locked !== 0, 'zhen_locked')); if (this.locked !== null) st.vel = V(Math.sin(this.facing) * this.locked, 0, Math.cos(this.facing) * this.locked); if (this.body?.sword) this.body.sword.visible = !this.bare; this.body?.update(dt, st); }
  stop(): void { if (this.body) { this.body.group.visible = false; if (this.body.sword) this.body.sword.visible = true; } this.game.extras.delete(this); }
}

/** Down the yard to the third roller: nobody on the ropes sees behind it */
export const yard: Beat = ({ game, fresh }) => {
  if (fresh) game.put('start'); const w = works(game), to = V(3.8, 0, 8.4), her = new Stands(game, YARD.at); let talk: Playing | null = game.talk('yard'); her.looks = () => (flat(game.hero.pos, her.pos) < 9 ? game.hero.pos : null);
  return { hands: 'walk', to, draw: (dt, b) => talk?.draw?.(dt, b), skip() { talk?.skip?.(); }, stop() { talk?.stop(); her.stop(); }, tick(dt) { w.yard.runs = !talk; her.to = w.yard.comes ? YARD.aside : YARD.at; if (talk && talk.tick(dt) === 'done') { talk.stop(); talk = null; } return !talk && flat(game.hero.pos, to) < 1.8 ? 'done' : 'on'; } } as Playing;
};
/** Out from behind it and up to her. He holds out the page; she looks at it once, and then at the gate, until he puts his arm down */
export const before: Beat = ({ game, fresh }) => {
  if (fresh || flat(game.hero.pos, YARD.at) < 1.6 || flat(game.hero.pos, YARD.at) > 4) game.put('before'); const w = works(game); w.yard.runs = false; if (w.yard.comes) w.yard.pump = null; const her = new Stands(game, YARD.at), page = new Shown(game, her.pos), gate = V(YARD.at.x + 1.5, 0.4, -4); game.extras.add(page); let seen = 0;
  const p = talkOf(game, 'before', her, 'zhen', { his: 0.8, theirs: 0 }, (now) => { if (now === 'log') page.out = true; else if (now) page.out = false; if (now === 'log') game.sound('rustle', game.hero.pos); }); her.looks = () => (page.out && seen > 1.1 ? gate : game.hero.pos);
  return { ...p, tick(dt) { if (page.out) seen += dt; return p.tick(dt); }, stop() { p.stop(); page.stop(); game.extras.delete(page); her.stop(); w.yard.runs = true; w.yard.next = 9; } };
};
/** The foreman's whistle. She lets her sword sink, and so does he, by himself; and they talk while it goes by */
export const pump: Beat = ({ game }) => {
  const w = works(game); game.put('pump'); w.yard.sends(3 + YARD.pump.hz); w.yard.runs = false; w.yard.drum = null; game.sound('bell', V(0, 3, 6)); const her = new Stands(game, YARD.aside, Math.PI / 2); her.looks = () => game.hero.pos; let talk: Playing | null = null, t = 0;
  return { hands: 'none', skip() { t = 99; talk?.skip?.(); }, draw: (dt, b) => talk?.draw?.(dt, b), lens: (dt) => talk?.lens?.(dt) ?? shot(V(6.6, 2.2, 8.2), V(0, 1.3, 2.6), 46), stop() { talk?.stop(); her.stop(); w.yard.runs = true; }, tick(dt) { t += dt; if (!talk && (w.yard.pump === null || w.yard.pump + YARD.pump.hz < 1.2 || t > 90)) talk = talkOf(game, 'the-pump', her, 'zhen', { his: 0.3, theirs: 0.35 }); return talk ? talk.tick(dt) : 'on'; } } as Playing;
};

type Part = 'wall' | 'comes' | 'last';
/** One part of the fight. The page's lens for two keeps her beside him in every picture (`duel`) */
const duel = (part: Part, o: { mark: string; done?(one: OneOnOne): Playing | null }): Beat => ({ game, fresh, tries }) => {
  const w = works(game), { fight, scene } = game, /** the fight is the city's, and so are its metres */ city = cityOf(game); cheekOf(game, false); if (fresh || tries || part === 'wall') game.put(o.mark); w.yard.runs = part !== 'last'; if (part === 'last') w.yard.pump = null; if (part !== 'wall') w.yard.drum = null; else w.yard.drum = YARD.drum.z, w.yard.rolls = false;
  const was = fight.moves, arts = (fight.moves = new Moves(fight, { does: (id) => KNOWS.includes(id) })), floor = new THREE.Group(); city.add(floor); let over = 0, held = 0, said = 0, talks: (() => void) | null = null, end: Playing | null = null;
  const LINES = ['m10/locked.elbow', 'm10/locked.dropped'], starts = part === 'wall' ? YARD.at : V(0, 0, 3.4), rim = (at: Vec): number => { const p = HERE.from(at); return Math.min(YARD.hx - 0.7 - Math.abs(p.x), p.z - 0.6, 21 - p.z); }, chest = (): Vec => HERE.from(one.foe.chest);
  /** she is moved by so much, told in the yard's metres */ const moves = (x: number, z: number): void => { const d = HERE.dir(x, z); one.foe.carry((p) => ({ x: p.x + d.x, y: p.y, z: p.z + d.z }), 0); };
  const past = new PastHer(), deaf = part === 'wall' ? fight.on((e) => { if (e.type === 'hit' && e.hit.foe === one.foe && e.hit.blocked) past.met(); }) : null;
  const hears = (e: DuelEvent | { type: 'opens' }): void => { if (e.type === 'lifts') game.sound('duel_point', chest()); else if (e.type === 'pulls') game.sound('rustle', chest()); else if (e.type === 'cut') { game.sound('jian_hit', chest()); if (part === 'wall') { w.yard.rolls = true; past.through(); } if (part === 'comes' && e.left === 1) held = 0.01; } };
  const one: OneOnOne = new OneOnOne(fight, part, { start: () => ({ at: HERE.to(starts.x, 0.03, starts.z), facing: HERE.out }), floor, y: HERE.at.y, spare: rim, middle: () => HERE.to(0, 0, 7), edge: (him, her) => Math.atan2(him.x - her.x, him.z - her.z) }, hears, game.him, bodies.get(game)), her: OneHand = one.her;
  her.veiled = () => w.yard.veiled; w.her = () => HERE.from(one.foe.pos); if (part === 'wall') { her.gives = her.walks = () => { /* she doesn't leave the line */ }; } game.wears(one.foe, { group: new THREE.Group(), draw: () => { /* `one` draws her */ } }); city.add(one.group); if (one.body.body) one.body.body.group.visible = true;
  /** a wall makes room for iron, and for nothing else */
  const aside = (): void => { const { foe } = one, to = w.yard.comes ? YARD.aside : YARD.at, p = HERE.from(foe.pos), d = flat(p, to); if (d < 0.06 || (foe.act && !foe.act.tell.struck)) return; const by = Math.min(d, 2.6 * DT); moves(((to.x - p.x) / d) * by, ((to.z - p.z) / d) * by); };
  const playing: Playing & { readonly todo: Todo | null } = {
    duel: true, get hands() { return end ? 'none' as const : 'all' as const; }, lens: (dt) => end?.lens?.(dt) ?? null, skip() { end?.skip?.(); }, get todo() { return null; },
    get prompt() { return part === 'last' && !end && arts.arts.find((a) => a.id === 'break')?.chance?.() ? { text: 'Go through', press: 'heavy' as const } : null; },
    draw(dt, between) { one.draw(dt, between); end?.draw?.(dt, between); },
    tick(dt) {
      if (end) return end.tick(dt); one.tick(); if (part === 'wall') { aside(); fight.tip = one.over ? null : past.tick(dt, w.yard.drum !== null && !w.yard.rolls, w.yard.comes); } else { const p = HERE.from(one.foe.pos), by = w.yard.out(p, 0.5); if (by || p.z < 0.7) moves(by?.x ?? 0, Math.max(0.7, p.z + (by?.z ?? 0)) - p.z); }
      // (they lock, and she teaches him out of habit)
      if (held > 0 && said < LINES.length) { held += dt; if (held > 0.5 + said * 3.4) talks = game.says(LINES[said++]); }
      if (fight.fighter.down || !fight.fighter.alive) return 'lost'; if (!one.over) return 'on'; over += dt; if (over < 0.7) return 'on'; end = o.done?.(one) ?? null; if (part === 'last') cheekOf(game, true); return end ? 'on' : 'done';
    },
    stop() { talks?.(); end?.stop(); deaf?.(); fight.tip = null; one.end(); if (one.foe && !one.foe.gone) fight.remove(one.foe); city.remove(floor); arts.end(); fight.moves = was; w.her = null; const b = bodies.get(game); if (b) { scene.add(b.group); b.group.visible = false; } },
  };
  return Object.assign(playing, { fight: { one, works: w } });
};
export const wall = duel('wall', { mark: 'fight' }), comes = duel('comes', { mark: 'fight' });
/** She touches the blood on her cheek, and nods to him, as she would to a pupil */
export const cheek = duel('last', { mark: 'fight', done: (one) => { let t = 0; const p = HERE.from(one.foe.pos), f = one.foe.facing - HERE.out; return { hands: 'none', skip() { t = 9; }, stop() { /* nothing */ }, tick: (dt) => ((t += dt) > 3 ? 'done' : 'on'), lens: (): Lens => shot(V(p.x + Math.sin(f + 0.5) * 1.5, 1.6, p.z + Math.cos(f + 0.5) * 1.5), V(p.x, 1.5, p.z), 34) }; } });
