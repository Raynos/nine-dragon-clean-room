// Top right: the round map, turned the way he looks, with the streets he can walk, foes, pins, the goal and north on its rim; the place's name
// under it, then one next action. The full list lives in the quest log.
import type { Vec } from '../../core/hook';
import { FAR, type Mmo, type Road, type Task } from '../state';
import { asTask, followed } from './quests';
import { settings } from '../../ui/settings';
import { chart, sized, type Ground } from './chart';
import { foesIn, levelsOf, warns } from './city-map';
import { h, put, say } from './dom';
import type { Seen } from './hud';
import { Plan } from './plan';
import { endless, fights, known, named } from './target';

/** metres from the middle to the rim, and how much further the ground is cut out */
const REACH = 26, MORE = 14, SCALE = 5;
/** whom the goal is about that stands over the whole story: it shows only where she is against him */
const HER = 'Zhen';
/** where the gangs come down to him: that, in place of the district's own levels */
const SHORT: Readonly<Record<'meets' | 'bites', string>> = { meets: 'Gangs at your level', bites: 'Gangs a level above' };
/** the road goes straight to the thing itself, by no corner and no gate: he flies there, or sees it before him. Nobody walks that */
const straight = (r: Road): boolean => Math.hypot(r.at.x - r.goal.x, r.at.y - r.goal.y, r.at.z - r.goal.z) < 0.5;

/** The current action shares the arrow's selection. A local event already
 * being played has a live count of its own. It never changes that selection. */
export function nextTask(mmo: Mmo): Task | null {
  const q = followed(mmo);
  const active = mmo.tasks.find(t => t.kind === 'event' && t.lines.some(l => l.of !== undefined && !l.done));
  const selected = q && (q.kind !== 'contract' || (q.id === mmo.job && q.id !== 'board')) ? asTask(q) : null;
  const t = active ?? selected ?? mmo.tasks.find(t => t.kind === 'event' || t.kind === 'camp');
  if (!t) return null;
  const pending = t.lines.filter(l => !l.done && !l.why);
  const step = pending.find(l => !l.above);
  // Keep attached counts and level warnings. Completed steps and the reasons
  // behind a job remain available to read in the log.
  const lines = pending.filter(l => l === step || l.above || (t.kind === 'event' && l.of !== undefined));
  return lines.length || t.at ? { ...t, lines } : null;
}

/** Only call a distance a walking distance when there is a road. The arrow
 * follows its next corner, while the label describes the destination. */
export function routeLabel(mmo: Mmo, from: Vec, goal: Vec | null | undefined, aloft: boolean): { metres: string; via: string } {
  const road = mmo.road(goal);
  if (!goal || (aloft && road)) return { metres: '', via: '' };
  const level = goal.y - from.y, floor = level > 2.6 ? ' · ↑ Above' : level < -2.6 ? ' · ↓ Below' : '';
  const walk = road && road.long > FAR && !straight(road) ? ' on foot' : '';
  // A phone may wrap the note just before its last unit. Use the same spacing as the fight cue.
  const via = road?.says?.replace(/(\d) m\b/g,'$1\u00a0m') ?? (road?.name ? `Via ${road.name}` : '');
  return { metres: `${mmo.metres(goal, from)} m${walk}${floor}`, via };
}

export class Compass {
  readonly root = h('aside', 'mmo-side'); readonly plan = new Plan(REACH + MORE, SCALE); readonly canvas = h('canvas', 'mmo-round');
  private readonly g = this.canvas.getContext('2d')!; private readonly place = h('span'); /** which levels it is for, as long as he is there: the large title says it for three seconds */ private readonly levels = h('small'); private readonly zone = h('div', 'mmo-zone', this.place, this.levels); private readonly quest = h('strong', 'mmo-quest'); private readonly far = h('span', 'mmo-far'); private readonly fight = h('p', 'mmo-fight'); private readonly tasks = h('div', 'mmo-tasks'); private readonly track: HTMLElement; private readonly goal: HTMLElement; private readonly todo = h('p', 'mmo-todo'); private readonly left = h('i'); private readonly share = h('div', 'mmo-share', this.left); private tasksAre = ''; private beat = 0; ground: Ground | null = null;
  constructor(private readonly mmo: Mmo, o: { quest: string; goal: HTMLElement; opens: () => void; /** the quest log */ log: () => void }) {
    this.canvas.setAttribute('role', 'img'); this.canvas.setAttribute('aria-label', 'Map of what is round you'); this.quest.textContent = o.quest;
    const disc = h('button', 'mmo-disc', this.canvas);
    disc.type = 'button';
    disc.setAttribute('aria-label', 'Open map');
    disc.addEventListener('click', o.opens);
    this.track = h('div', 'mmo-track', h('div', 'mmo-main', this.quest, this.far), this.todo, this.share, o.goal, this.fight, this.tasks);
    this.goal = o.goal;
    this.track.setAttribute('role', 'button');
    this.track.title = 'Open quest log';
    this.track.addEventListener('click', o.log);
    // A player with nothing selected still needs a way into the log on glass.
    const journal = h('button', 'mmo-journal', 'Quest log');
    journal.type = 'button';
    journal.addEventListener('click', o.log);
    this.root.append(disc, this.zone, this.track, journal);
  }
  private paper: ReturnType<typeof sized> | null = null; private asks = 0;
  draw(dt: number, now: Seen, to: Vec | null, comes: Vec | null = null, todo: string | null = null, only = false, share: number | null = null): void {
    /* (a beat that asks what its step asks anyway: it stood there twice) */ if (todo && !this.goal.hidden && (this.goal.textContent ?? '').includes(todo.replace(/\.$/, ''))) todo = null;
    const p = now.hero.pos, { mmo } = this;
    this.beat += dt;
    this.root.classList.toggle('folded', !settings.mini);
    if (settings.mini) {
      this.plan.follow(now.fight.phys, p, dt, MORE - 4, !!now.deck);
      if (this.asks-- <= 0) { this.asks = 12; this.paper = sized(this.canvas); }
      chart(this.g, this.paper!, { ground: now.deck ? this.ground : null, reach: now.deck && this.ground ? this.ground.reach : REACH, yaw: now.cam.look.yaw, round: true, plan: this.plan, now, mmo, to, beat: this.beat });
    } else this.asks = 0;
    const name = mmo.area?.name ?? mmo.zone ?? '', of = mmo.area ? levelsOf(mmo.area.id, (q) => !!mmo.city?.done(q)) ?? mmo.area.levels : null; const meets = mmo.area ? foesIn(mmo.area, (q) => !!mmo.city?.done(q), mmo.level) : null; say(this.place, name); /* (mission 2 leads a beginner through the New Tower: 'Levels 16 to 18' stood there, over men of level 2) */ say(this.levels, meets === 'meets' || meets === 'bites' ? SHORT[meets] : of ? of[0] === of[1] ? `Level ${of[0]}` : `Levels ${of[0]} to ${of[1]}` : ''); this.zone.hidden = !name; this.zone.classList.toggle('above', warns(meets));
    say(this.far, routeLabel(mmo, p, to, now.cam.aloft).metres);
    say(this.todo, todo ?? ''); this.todo.hidden = !todo; this.share.hidden = !todo || share === null; if (share !== null) { put(this.left, 'transform', `scaleX(${Math.max(0, Math.min(1, share)).toFixed(3)})`); this.share.classList.toggle('ends', share < 0.25); } this.track.classList.toggle('now', !!todo); this.track.classList.toggle('only', only); this.drawFight(now, comes, todo);
    const stated = !!todo || (!this.goal.hidden && !!this.goal.textContent) || !this.fight.hidden;
    this.drawTask(p, now.cam.aloft, only || stated ? null : nextTask(mmo));
    this.track.hidden = !this.quest.textContent && !stated && !this.tasks.childElementCount;
  }
  /** what a fight asks of him, counted: how many are left here, or how many are on their way and how far off */
  private drawFight(now: Seen, comes: Vec | null, todo: string | null): void {
    const p = now.hero.pos, men = now.fight.foes.filter((f) => f.awake && fights(f)), far = (q: Vec): number => Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z), here = men.filter((f) => !known(f) || far(f.pos) < 14), names = new Set(men.map((f) => f.name)), who = names.size === 1 ? [...names][0] : 'Enemies';
    // (alone with one who is more than a common man: him, and nothing of what else there is to do)
    const duel = men.length === 1 && (named(men[0]!) || men[0]!.rank !== 'common'); this.track.classList.toggle('duel', duel); this.track.classList.toggle('hers', men.some((f) => f.name === HER));
    // (a fight against the clock has it in the event of that man's name: its line stands for "Beat him")
    const event = duel ? this.mmo.tasks.find((t) => t.kind === 'event' && t.name === men[0]!.name)?.lines[0]?.text : undefined;
    /* (his frame names him already: on a phone the box goes, unless it has more to say) */ this.track.classList.toggle('plain', duel && !event && !todo); const asks = men.length === 1 && endless(men[0]) ? '' : duel ? event ?? `Beat ${men[0]!.name}` : here.length ? `${who}: ${men.length} left` : men.length ? `${who}: ${men.length} coming, ${Math.round(Math.min(...men.map((f) => far(f.pos))))}\u00a0m` : comes ? `More are coming, ${Math.round(far(comes))}\u00a0m` : ''; /* (never what the goal says already) */ say(this.fight, [todo ?? '', ...[...this.goal.children].map((q) => q.textContent ?? '')].some((q) => q.replace(/\.$/, '') === asks) ? '' : asks); this.fight.hidden = !this.fight.textContent; /* (Kang on his step can't be beaten, so nothing is asked: an empty frame stood under the round map) */ this.track.classList.toggle('bare', duel && this.fight.hidden && !todo && !this.goal.textContent);
  }
  private drawTask(p: Vec, aloft: boolean, t: Task | null): void {
    if (!t) {
      if (this.tasksAre) { this.tasksAre = ''; this.tasks.replaceChildren(); }
      return;
    }
    const { metres, via } = routeLabel(this.mmo, p, t.at, aloft);
    const is = JSON.stringify([t.id, t.kind, t.name, t.lines, metres, via]);
    if (is === this.tasksAre) return;
    this.tasksAre = is;
    this.tasks.replaceChildren(h('section', t.kind,
      h('div', 'mmo-main', h('strong', 'mmo-quest', t.name), h('span', 'mmo-far', metres.replace(' m','\u00a0m'))),
      ...t.lines.map(l => h('p', l.above ? 'above' : '', h('span', '', l.above ? `⚠ ${l.text}` : l.text),
        ...(l.of !== undefined ? [h('b', '', `${l.have ?? 0}/${l.of}`)] : []))),
      ...(via ? [h('p', 'mmo-by', via)] : []),
    ));
  }
}
