// The MMO's screen over the picture: who he is, whom he fights, the round map, the goal with its distance, what his hands can do, what he has
// just won. It draws only what is true: from the fight (health, breath, cooldowns, foes, damage) and from the board (src/mmo/state.ts).
// The page calls draw() once a picture, after the picture's lens is set, and says whether the screen is the player's now.
import type * as THREE from 'three/webgpu';
import type { SpringCamera } from '../../actors/camera';
import { ArcStrip, inHand } from '../../bow/strip';
import type { FightEvent } from '../../combat/events';
import type { Fight } from '../../combat/fight';
import type { Kit } from '../../combat/kit';
import { SKILLS, TECHNIQUES, type SkillId } from '../../combat/skills';
import type { Vec } from '../../core/hook';
import type { Input } from '../../core/input';
import { press, SHEET, type WayId } from '../../core/sheet';
import type { Carrier } from '../../kit/carry';
import { M } from '../../metrics';
import { portrait } from '../../talk/book';
import { deed, icon, NAMED, picture, type DeedId } from '../../ui/icons';
import { settings } from '../../ui/settings';
import type { Mmo, Note } from '../state';
import { adds, APART, tells, others, titled, type Tally } from './tally';
import type { AnswersSave } from '../../zone/parts/answers';
import { Learned } from './answers';
import { followed, QuestPane } from './quests';
import { metersNeeded, Notices, NOTICE_SECONDS } from './quiet';
import { kindOf, ShopPane } from './shop';
import { Signs } from './signs';
import { Bag } from './bag';
import { BigMap } from './bigmap';
import { blows } from './blows';
import type { Ground } from './chart';
import { calledAs, foesIn, levelsOf, SAYS, warns } from './city-map';
import { Compass } from './compass';
import { h, Meter, put, say } from './dom';
import { Over } from './over';
import { Target } from './target';
import { Entering } from './entering';
import { News } from './news';
import './hud.css';

/** what it needs of a place's game (pages/one/types.ts, PlayedGame) */
export interface Seen { readonly fight: Fight; readonly hero: Carrier; readonly cam: SpringCamera; readonly camera: THREE.PerspectiveCamera; readonly kit: Kit; readonly deck?: unknown; readonly drift?: { gone: number; end?: number | null } }
export interface Now {
  /** the screen is his: no film, no talk, no black */ show: boolean;
  /** a film is on, not only a talk */ film?: boolean;
  /** what his hands may do here */ hands: 'all' | 'walk' | 'none';
  /** where he has to go now, if the beat says so */ to: Vec | null;
  /** where the next enemies come from, as long as they are not there yet */ comes?: Vec | null;
  /** the one thing to do now, over the goal */ todo?: string | null; /** how much of it is left, 0 to 1 */ share?: number | null; /** nothing beside it counts now */ only?: boolean;
}
interface Slot { id: WayId; /** why it is lit */ tag: HTMLElement; root: HTMLElement; art: HTMLElement; key: HTMLElement; count: HTMLElement; was: string }
const SKILL: Record<SkillId, DeedId> = { rise: 'swallow', reversal: 'gale', sweep: 'thunder', ultimate: 'dragon' };
/** a mouse button's name is too long for a key */
const SHORT: Readonly<Record<string, string>> = { 'Left click': 'LMB', 'Right click': 'RMB', 'Side button': 'M4', 'Left stick in': 'L3' };
/** s a large title may wait for a fight to end */
const STALE = 12;
/** below that level the sign over a plain man names the key too */ const SURE = 4;
interface Line { el: HTMLElement; at: number; place: string; /** what men of one name have brought */ tally?: Tally; /** the thing in his bag it speaks of */ of?: number }

export class Hud {
  readonly root = h('div', 'mmo'); readonly compass: Compass; readonly map: BigMap; readonly bag: Bag; readonly shop: ShopPane; readonly quests: QuestPane; private readonly signs = new Signs();
  private readonly over: Over; private readonly target: Target; private readonly learned: Learned;
  private readonly hp = new Meter('hp'); private readonly breath = new Meter('breath'); private readonly level = h('b', 'mmo-level'); private readonly frame: HTMLElement; private readonly buffs = h('div', 'mmo-buffs');
  private readonly listen = new AbortController();
  private readonly arc = new ArcStrip();
  private reading = false; private lastAction = 0;
  private readonly slots: Slot[] = []; private readonly bar = h('div', 'mmo-bar'); private readonly xp = h('div', 'mmo-xp'); private readonly xpFill = h('i'); private readonly xpText = h('span');
  private readonly log = h('div', 'mmo-log'); private readonly logRows = h('div', 'mmo-log-rows'); private readonly notices = new Notices<Line>(); private readonly toast = h('div', 'mmo-toast'); private toasts: Note[] = []; /** the one that stands there now */ private stands: Note | null = null; private readonly news = new News(); /** when each was put in line */ private readonly since = new WeakMap<Note, number>(); private clock = 0; /** the better things he has been told of (null: not looked yet) */ private told: Set<number> | null = null; private toastLeft = 0;
  private readonly heard = new WeakSet<Fight>(); private fight: Fight | null = null; private shown = false; private buffsAre = ''; private readonly keys = h('div', 'mmo-keys'); private keysAre = ''; private readonly entering = new Entering(); private readonly has: readonly ('bag' | 'log' | 'map' | 'menu')[];

  /** `goal`: the page's own goal line, which moves in under the round map */
  constructor(readonly mmo: Mmo, private readonly input: Input, o: { who: string; name: string; quest: string; goal: HTMLElement; /** what he has learned of the bosses' blows, as his save keeps it */ answers?: AnswersSave; menu?: () => void; /** what is to be painted under the maps on a riding roof */ ground?: () => Promise<Ground>; /** the game stands still, and gives the mouse free, as long as a window needs it */ still?: (on: boolean) => void }) {
    const face = portrait(o.who), art = h('span', 'mmo-face'); if (face) art.style.backgroundImage = `url("${face}")`;
    const pocket = h('span', 'mmo-pocket');
    pocket.innerHTML = icon('bag');
    const bag = h('button', 'mmo-medal', art, this.level, pocket);
    bag.type = 'button';
    bag.disabled = !o.still;
    bag.setAttribute('aria-label', o.still ? 'Open bag' : o.name);
    bag.addEventListener('click', () => { if (!this.fight?.fighter.arc?.rehearsal) this.bag.turn(true); });
    this.frame = h('section', 'mmo-me', bag, h('div', 'mmo-me-bars', h('strong', '', o.name), this.hp.root, this.breath.root));
    this.frame.setAttribute('aria-label', o.name);
    this.root.append(this.arc.root);
    // Map, quest log, bag and menus own Tab while open. The street only
    // borrows it for as long as it is held. Never latch on a lost key-up.
    const { signal } = this.listen;
    addEventListener('keydown', (e) => {
      if (e.code === 'Tab' && this.shown && !this.input.blocked && !e.altKey && !e.ctrlKey && !e.metaKey && !e.repeat) this.reading = true;
    }, { signal });
    addEventListener('keyup', (e) => { if (e.code === 'Tab') this.reading = false; }, { signal, capture: true });
    addEventListener('blur', () => { this.reading = false; }, { signal });
    this.learned = new Learned(o.answers); this.compass = new Compass(mmo, { quest: o.quest, goal: o.goal, opens: () => this.map.turn(), log: () => this.quests.turn(true) }); this.map = new BigMap(mmo, o.quest, o.still ?? null, () => [settings.keys.map]); this.bag = new Bag(mmo, { who: o.who, name: o.name, health: () => this.fight?.fighter.maxHp ?? 0, still: o.still ?? null, closes: () => [settings.keys.bag, settings.keys.character] }); this.shop = new ShopPane(mmo, o.still ?? null); this.quests = new QuestPane(mmo, o.still ?? null, () => [settings.keys.log], () => this.history()); this.over = new Over(() => this.input.isHeld('parry')); this.target = new Target();
    for (const id of ['attack', 'heavy', 'parry', 'dodge', 'jump', 'grapple', ...TECHNIQUES] as WayId[]) this.slot(id);
    this.xp.append(this.xpFill, this.xpText); const foot = h('div', 'mmo-foot', this.bar, this.xp);
    const menu = h('button', 'mmo-menu'); menu.type = 'button'; menu.innerHTML = icon('menu'); menu.setAttribute('aria-label', 'Menu'); menu.hidden = !o.menu; menu.addEventListener('click', () => o.menu?.());
    this.root.append(this.signs.root, this.over.root, this.frame, this.buffs, this.target.root, this.compass.root, foot, this.log, this.toast, menu, this.keys, this.map.root, this.bag.root, this.shop.root, this.quests.root, this.over.front); this.root.classList.toggle('has-bag', !!o.still); this.has = [...(o.still ? ['bag', 'log'] as const : []), 'map', 'menu']; this.log.append(this.logRows); this.log.setAttribute('role', 'log'); document.body.append(this.root); document.body.classList.add('has-mmo');
    mmo.on((n) => this.note(n)); void o.ground?.().then((x) => { this.compass.ground = this.map.ground = x; });
  }

  /** s that nobody has been after him */ private calm = 2;
  private stopped = false; private measured = 0; private readonly upright = matchMedia('(max-aspect-ratio: 1/1) and (max-width: 700px)');
  /** on an upright phone the tracker and the log grow downwards: whom he fights and what he can press stand under both, however long they are */
  private lays(dt: number): void {
    if ((this.measured -= dt) > 0) return; this.measured = 0.25; const { style } = document.body; if (!this.upright.matches) { for (const x of ['--under', '--tasks', '--foe']) style.removeProperty(x); return; }
    const low = (el: HTMLElement): number => { const r = el.getBoundingClientRect(); return r.height > 4 ? r.bottom : 0; }; const tasks = low(this.compass.root); style.setProperty('--tasks', `${Math.ceil(tasks + 8)}px`); style.setProperty('--under', `${Math.ceil(Math.max(tasks, low(this.logRows)) + 8)}px`); const foe = this.target.root.offsetHeight; if (foe) style.setProperty('--foe', `${foe}px`);
  }
  private slot(id: WayId): void {
    if (id === ('rise' as WayId)) this.bar.append(h('span', 'mmo-gap'));
    const art = h('span', 'mmo-art'), key = h('kbd'), count = h('em'), tag = h('b', 'mmo-tag'), root = h('div', 'mmo-slot', art, count, key, tag); this.bar.append(root); this.slots.push({ id, tag, root, art, key, count, was: '' });
  }

  /** The page goes on without this screen: windows shut, no key heard, nothing of it left in the page. Before the next one is made */
  stop(): void {
    if (this.stopped) return; this.stopped = true; this.listen.abort(); this.over.clear(); for (const w of [this.bag, this.shop, this.quests, this.map]) w.stop(); this.fight = null; this.root.remove(); document.body.classList.remove('mmo-on', 'has-mmo'); for (const x of ['--under', '--tasks', '--foe']) document.body.style.removeProperty(x);
  }

  private odd = false; private unseen = 0;
  draw(dt: number, g: Seen, now: Now): void {
    if (this.stopped) return;
    if (!this.heard.has(g.fight)) { this.heard.add(g.fight); g.fight.on((e) => { if (this.fight === g.fight) this.hears(e, g); }); }
    if (this.fight !== g.fight) { this.fight = g.fight; this.over.clear(); this.target.clear(); }
    if (now.show !== this.shown) { this.shown = now.show; this.root.classList.toggle('on', now.show); document.body.classList.toggle('mmo-on', now.show); if (!now.show) { this.over.clear(); this.signs.clear(); } this.map.shut(); }
    if (!now.show || this.input.blocked) this.reading = false;
    const rehearsal = !!g.fight.fighter.arc?.rehearsal;
    this.root.classList.toggle('rehearsal', rehearsal);
    if (now.film) this.entering.film(); const maps = this.input.consumeUi('map'), bags = [this.input.consumeUi('bag'), this.input.consumeUi('character')].some((x) => x), logs = this.input.consumeUi('log'); if (!now.show) return;
    // The smith lent this fight. Take no achievements or boss answers
    // from it and leave the street's goals, bag and map at the counter.
    if (rehearsal) {
      this.meters(dt, g); this.drawBar(g, now);
      this.root.classList.remove('resting', 'full', 'reading');
      this.target.draw(dt, g.fight, g.hero.pos);
      this.over.draw(dt, g, [this.target.root, this.frame]);
      this.over.points(g, null, null, null, null, does => this.input.device === 'touch' ? '' :
        press(does, this.input.device, settings.keys).caps.map(c => SHORT[c] ?? c).join('+'));
      this.lays(dt); return;
    }
    if (logs) { this.map.shut(); this.quests.turn(true); } if (this.mmo.shop && !this.shop.on) { this.map.shut(); this.shop.turn(true); } if (maps) this.map.turn(); if (this.mmo.trip) { this.mmo.trip = false; if (this.mmo.city) this.map.trip(); } if (bags) { this.map.shut(); this.bag.turn(true); }
    const { area } = this.mmo; if (this.entering.tells(area && calledAs(area, (q) => !!this.mmo.city?.done(q), this.mmo.level), g.hero.pos, dt) && area) { /* (what he found where he comes from is no news here) */ const old = (n: Note): boolean => (n.type === 'zone' || n.type === 'found') && this.clock - (this.since.get(n) ?? 0) > 0.5; this.toasts = this.toasts.filter((n) => !old(n)); if (/ (zone|found)$/.test(this.toast.className) || (/ task$/.test(this.toast.className) && this.toastLeft < 2)) this.toastLeft = Math.min(this.toastLeft, 0); if (!this.toasts.some((t) => t.type === 'zone' && t.name === area.name)) { const name: Note = { type: 'zone', name: area.name, ...(area.under ? { under: area.under } : {}), /* (in the middle of a mission only its name: it leads him there, and "Gangs a level above you" is no news then) */ ...(this.mmo.leads ? {} : { ...((levels) => (levels ? { levels } : {}))(levelsOf(area.id, (q) => !!this.mmo.city?.done(q)) ?? area.levels), foes: foesIn(area, (q) => !!this.mmo.city?.done(q), this.mmo.level) }) }; this.news.names(name, area.id); this.toasts.push(name); } }
    this.calm = g.fight.fighting ? 0 : this.calm + dt;
    /* (dark, and he stood there again: nobody said that he had been beaten, nor that he keeps what he has. Only in the city: a bout or a drill elsewhere says itself how it ended) */ if (this.mmo.city) { const { alive, down } = g.fight.fighter; if (!alive || down) this.fell = true; else if (this.fell) { this.fell = false; this.note({ type: 'beaten' }); } } else this.fell = false;
    const { fight, hero } = g, f = fight.fighter;
    this.meters(dt, g);

    this.drawBuffs(g); this.drawBar(g, now); this.drawXp(); this.drawKeys(); this.drawBetter(); this.learned.tick(dt, fight); this.target.draw(dt, fight, hero.pos);
    const safe = !this.target.root.hidden || this.reading ? 0 : Math.min(this.clock, this.calm);
    this.root.classList.toggle('resting', safe >= NOTICE_SECONDS && this.clock - this.lastAction >= NOTICE_SECONDS);
    this.root.classList.toggle('reading', this.reading);
    this.root.classList.toggle('full', !metersNeeded(safe, f.hp, f.maxHp, hero.stamina, M.staminaMax, this.over.winded, settings.meters));
    /* (the round map is drawn anew in every second picture) */ this.unseen += dt; if (this.odd = !this.odd) { this.compass.draw(this.unseen, g, now.to, now.comes, now.todo, now.only, now.share ?? null); this.unseen = 0; } this.over.draw(dt, g, [this.target.root, this.compass.root, this.frame, ...(this.toast.classList.contains('on') ? [this.toast] : [])]);
    this.over.points(g, this.mmo.shows(now.to, hero.pos), now.comes ?? null, this.mmo.shows(followed(this.mmo)?.at ?? null, hero.pos), this.learned, (does) => (this.input.device === 'touch' ? '' : press(does, this.input.device, settings.keys).caps.map((c) => SHORT[c] ?? c).join('+')), [now.to, followed(this.mmo)?.at ?? null].map((at) => (at && !(g.cam.aloft && this.mmo.road(at)) ? this.mmo.metres(at, hero.pos) : null)) as [number | null, number | null], this.mmo.level < SURE);
    this.signs.draw(dt,g,this.mmo,(x,low,half,tall) => this.over.covered(x,low,half,tall),
      this.over.goals,b => this.over.obstructsName(b));
    this.map.draw(dt, g, now.to); this.drawLog(dt, !g.hero.grounded); this.drawNotice(); this.lays(dt);
  }

  private meters(dt: number, g: Seen): void {
    const { fight, hero } = g, f = fight.fighter, low = f.hp > 0 && f.hp < f.maxHp * .3;
    this.hp.set(f.hp, f.maxHp, dt); this.breath.set(hero.stamina, M.staminaMax, dt);
    say(this.level, String(this.mmo.level));
    this.frame.classList.toggle('low', low); this.frame.classList.toggle('winded', this.over.winded);
    this.root.classList.toggle('low', low); this.root.classList.toggle('fighting', fight.fighting);
  }
  private drawBuffs(g: Seen): void {
    const f = g.fight.fighter, all = [...this.mmo.has.map((b) => ({ ...b })),
      ...(f.counter > 0 ? [{ id: 'counter', name: 'Counter', deed: 'cut' as DeedId, left: f.counter, of: null, bad: false }] : []),
      ...(f.edge > 0 ? [{ id: 'edge', name: 'Sharp edge', deed: 'blade' as DeedId, left: f.edge, of: null, bad: false }] : [])];
    const is = all.map((b) => b.id).join(); if (is !== this.buffsAre) { this.buffsAre = is; this.buffs.replaceChildren(...all.map((b) => { const el = h('span', b.bad ? 'bad' : '', h('i'), h('em')); el.firstElementChild!.innerHTML = deed(b.deed); el.title = b.name; el.setAttribute('aria-label', b.name); return el; })); }
    all.forEach((b, i) => say(this.buffs.children[i].lastElementChild as HTMLElement, b.left === null ? '' : b.left < 10 ? b.left.toFixed(1) : b.left > 99 ? `${Math.ceil(b.left / 60)} min` : String(Math.ceil(b.left))));
  }

  /** what his hands can do: its picture, its key, how long until it is there again. Pale: not just now (no breath, nothing in the hook's reach).
   *  It shines, and says why, only while there is something to be had by it at once: a counter, a throw, his ultimate */
  private drawBar(g: Seen, now: Now): void {
    const f = g.fight.fighter, kit = g.kit.now(), { device, keys } = { device: this.input.device, keys: settings.keys }, names = kit.names ?? {};
    this.arc.draw(f.arc, this.input);
    for (const s of this.slots) {
      const way = inHand(s.id, !!f.arc?.drawn);
      const id = way as string, skill = (TECHNIQUES as readonly string[]).includes(id) ? SKILLS[id as SkillId] : null, locked = !!skill && f.skilled < skill.level;
      const wait = !skill ? (id === 'grapple' ? Math.max(0, f.hookCool) : 0) : locked ? 0 : id === 'ultimate' ? 0 : f.cooldowns[id as 'rise'], of = skill?.cooldown ?? 0, charge = id === 'ultimate' && !locked ? f.ultimate?.charge ?? 0 : 1;
      const name = skill ? skill.name : id === 'attack' ? names.attack ?? 'Cut' : id === 'grapple' ? names.grapple ?? 'Hook' : SHEET[way].name;
      const caps = press(way, device, keys).caps.map((c) => SHORT[c] ?? c).join('+'), art = skill ? SKILL[skill.id] : id === 'heavy' ? 'heavy' : NAMED[name] ?? (id as DeedId);
      const is = `${art} ${caps} ${locked} ${name}`; if (is !== s.was) { s.was = is; s.art.innerHTML = deed(art); say(s.key, locked ? `Lv ${skill!.level}` : caps); s.root.setAttribute('aria-label', name); s.root.classList.toggle('locked', locked); }
      const fights = !['jump', 'dodge', 'grapple'].includes(id), off = !locked && ((now.hands !== 'all' && (fights || now.hands === 'none')) || (id === 'dodge' && g.hero.stamina < g.hero.dodgeCost) || (id === 'grapple' && !g.hero.hook && !(kit.lit as readonly string[] | undefined)?.includes(id)));
      const down = !locked && !off && this.input.isHeld(way as Parameters<Input['isHeld']>[0]);
      if (down) this.lastAction = this.clock;
      s.root.classList.toggle('off', off); s.root.classList.toggle('down', down);
      const lit = !locked && !off && (!!(kit.lit as readonly string[] | undefined)?.includes(id) || (id === 'ultimate' && charge >= 1));
      s.root.classList.toggle('lit', lit); say(s.tag, !lit ? '' : id === 'ultimate' ? 'Ready' : name);
      put(s.root, '--wait', (of ? Math.min(1, wait / of) : id === 'ultimate' && !locked ? 1 - charge : 0).toFixed(3)); say(s.count, wait > 0.05 && of ? (wait < 3 ? wait.toFixed(1) : String(Math.ceil(wait))) : id === 'ultimate' && !locked && charge < 1 ? `${Math.floor(charge * 100)}%` : '');
    }
  }
  /** the windows and their keys, bottom right */
  private drawKeys(): void {
    const caps = this.has.map((id) => press(id, this.input.device, settings.keys).caps.at(-1) ?? ''), is = caps.join(); if (is === this.keysAre) return; this.keysAre = is;
    this.keys.replaceChildren(...this.has.map((id, i) => { const el = h('span'); el.innerHTML = icon(id); el.setAttribute('aria-label', SHEET[id].name); el.append(h('kbd', '', caps[i])); return el; }));
  }
  /** what lies in the bag and is better than what he wears: a mark on the bag, and a line once for each (a tap on it opens the bag) */
  private drawBetter(): void {
    const all = this.mmo.bag.filter((t) => t.better === 1); this.root.classList.toggle('better', all.length > 0); const first = !this.told; this.told ??= new Set();
    for (const t of all) { if (this.told.has(t.id)) continue; this.told.add(t.id); if (first) continue;
      const l = this.line('better', `Better than your ${kindOf(t)}`, ...(this.input.device === 'touch' ? [] : [h('kbd', '', press('bag', this.input.device, settings.keys).caps.at(-1) ?? '')])); l.of = t.id; l.el.addEventListener('click', () => this.bag.turn(true)); }
    /* (he wears it by now, or has sold it) */ for (const l of [...this.notices.entries]) if (l.of !== undefined && !all.some((t) => t.id === l.of)) this.notices.remove(l);
  }
  private drawXp(): void { const { level, xp, next } = this.mmo; put(this.xpFill, 'transform', `scaleX(${next ? (xp / next).toFixed(4) : 1})`); say(this.xpText, next ? `Level ${level}   ${xp.toLocaleString('en')} / ${next.toLocaleString('en')} XP` : `Level ${level}`); }

  private hears(e: FightEvent, g: Seen): void { if (!this.shown) return; this.over.hears(e, g); this.target.hears(e); if (g.fight.fighter.arc?.rehearsal) return; this.learned.hears(e, g.fight); if (blows.on) this.tells(e); }

  private line(cls: string, ...kids: (Node | string)[]): Line {
    const line = { el: h('p', cls, ...kids), at: this.clock, place: this.mmo.area?.name ?? '' };
    this.notices.add(line, this.clock, cls === 'reply' && this.stands?.type === 'zone' ? this.mmo.area?.id : undefined);
    return line;
  }
  private history(): { text: string; place: string }[] {
    // The log stays readable after a change of bindings or input device.
    return [...this.notices.entries].reverse().map(({ el, place }) => ({
      place, text: Array.from(el.childNodes).filter((n) => n.nodeName !== 'KBD' && n.nodeName !== 'I').map((n) => n.textContent).filter(Boolean).join(' · '),
    }));
  }
  private drawNotice(): void {
    const el = this.notices.current(this.clock, this.calm, this.toastLeft > -0.5, this.mmo.area?.id)?.el ?? null;
    if (this.logRows.firstElementChild === el) return;
    this.log.classList.toggle('has', !!el && this.input.device !== 'touch');
    if (el) this.logRows.replaceChildren(el);
    else this.logRows.replaceChildren();
  }
  /** one more of that name: his line comes down to the end again and counts on */
  private counts(from: string, xp: number): void {
    let l = this.notices.entries.find((x) => x.tally?.from === from && this.clock - x.at < APART);
    if (l) {
      l.at = this.clock;
      this.notices.add(l, this.clock);
      adds(l.tally!, xp, this.mmo.pins.filter((m) => m.kind === 'boss').map((m) => m.name));
    } else {
      l = this.line('xp');
      l.tally = { from, men: 1, xp, coins: 0 };
    }
    this.reads(l);
  }
  private reads(l: Line): void { const t = tells(l.tally!), who = h('small', '', t.who), coins = t.coins ? [h('b', '', t.coins)] : []; l.el.replaceChildren(...(t.first ? [who, t.xp, ...coins] : [t.xp, ...coins, who])); l.el.classList.toggle('and', !!t.coins); }
  /** the blows, if he wants them in the log */
  private tells(e: FightEvent): void {
    if (e.type === 'hit') { const { hit } = e; if (hit.amount > 0) this.line('blow', h('span', '', 'You hit ', h('b', '', hit.foe.name), ` for ${Math.round(hit.amount)}${hit.crit ? ', critical' : ''}`)); else if (hit.blocked) this.line('blow', h('span', '', h('b', '', hit.foe.name), ' blocks you')); }
    else if ((e.type === 'hurt' || e.type === 'scathed') && e.amount > 0) this.line('blow bad', `You take ${Math.round(e.amount)}`); else if (e.type === 'broken') this.line('blow good', `${e.foe.name} is staggered`); else if (e.type === 'parry') this.line('blow good', e.precise ? 'Perfect parry' : 'Parried');
  }
  /** he lies there */ private fell = false;
  /** a line in the log, and for what is rare a large one over the picture */
  private note(n: Note): void {
    const line = this.line.bind(this);
    if (n.type === 'xp') { if (n.from) this.counts(n.from, n.amount); else line('xp', `+${n.amount} experience`); if (n.at) this.over.number(n.at, `+${n.amount} XP`, 'xp'); }
    else if (n.type === 'coins') {
      // (what one man brings stands in one line)
      const of = this.notices.entries.find((l) => l.tally && l.tally.from === n.from && this.clock - l.at < 0.3); if (of) { of.tally!.coins += n.amount; this.reads(of); } else line('coins', `+${n.amount} coins`, ...(n.from ? [h('small', '', n.from)] : []));
    }
    else if (n.type === 'loot') { const art = h('i'); if (n.picture) art.innerHTML = picture(n.picture); line(`loot q${n.quality}`, ...(n.picture ? [art] : []), `${n.name}${(n.count ?? 1) > 1 ? ` x${n.count}` : ''}`); }
    else if (n.type === 'say') line('reply', n.text);
    else {
      // History records it even if the large announcement cannot be shown.
      const small = n.type === 'task' && this.calm < 2;
      if (n.type === 'task') line(n.what === 'new' ? 'task' : 'task done', `${n.what === 'new' ? 'Accepted' : n.what === 'done' ? 'Done' : n.what === 'rests' ? titled(n) : 'Failed'}: ${n.name}`);
      if (n.type === 'level') line('level', `You are level ${n.level} now`, ...n.gives);
      if (n.type === 'beaten') line('task done', 'Beaten. You keep your coins and your things');
      if (n.type === 'found') line('task', `${n.word}: ${n.name}`);
      // (what a later one overtakes is dropped: a contract that is done is not new any more)
      if (n.type === 'task') for (let i = this.toasts.length; i--; ) { const t = this.toasts[i]!; if (t.type === 'task' && t.name === n.name) this.toasts.splice(i, 1); }
      if (small) return; this.since.set(n, this.clock); this.news.tells(n, this.clock, this.mmo.area?.id ?? null); this.toasts.push(n); }
  }
  /** what is left to do after a side story, and the text itself while it stands there: its metres are those of the tracker, and the way on foot is known a moment later */
  private under: HTMLElement | null = null;
  private after(n: Note): string | null {
    if (n.type !== 'task') return null; const { mmo, fight } = this, q = mmo.quests.find((x) => x.id === mmo.followed && x.kind === 'side' && x.state !== 'done' && x.state !== 'later' && !x.rests && x.name !== n.name), him = fight?.hero.pos;
    return others(n, mmo.quests, this.input.device === 'touch' ? '' : press('log', this.input.device, settings.keys).caps.at(-1) ?? '', q?.at && him ? { name: q.name, far: mmo.metres(q.at, him) } : null);
  }
  private drawLog(dt: number, airborne: boolean): void {
    if (this.under && this.stands) { const text = this.after(this.stands); if (text) say(this.under, text); }
    this.clock += dt; const old = (n: Note): boolean => this.news.gone(n, this.clock, this.mmo.area?.id ?? null, this.mmo.tasks, airborne); this.toasts = this.toasts.filter((n) => !old(n)); if (this.stands && old(this.stands)) this.toastLeft = Math.min(this.toastLeft, 0);
    if (this.calm === 0) this.toastLeft = Math.min(this.toastLeft, 0); /* (one that stands there goes as somebody comes at him) */ if ((this.toastLeft -= dt) > 0) return; if (this.toastLeft > -0.5) { this.toast.classList.remove('on'); this.stands = null; this.mmo.banner = false; return; } /* (nothing large while somebody is after him, and for two seconds after: the log has it at once) */ if (this.calm < 2) return;
    // (and what had to wait long is no news any more, but a new level)
    let n = this.toasts.shift(); while (n && n.type !== 'level' && this.clock - (this.since.get(n) ?? this.clock) > STALE) n = this.toasts.shift(); if (!n) return;
    const rows = n.type === 'level' ? [h('small', '', 'Level up'), h('strong', '', `Level ${n.level}`), ...n.gives.map((x) => h('span', '', this.input.device !== 'touch' ? `New: ${x}` : /* (on glass it is on a button that wasn't there before, and from the second on they share it) */ n.level === 2 ? `New button: ${x}` : `New: ${x}. Hold \u2726 to pick it`))]
      : n.type === 'zone' ? [h('strong', warns(n.foes) ? 'above' : '', n.name), ...(n.under ? [h('span', '', n.under)] : []), ...(n.levels ? [h('small', warns(n.foes) ? 'above' : '', n.levels[0] === n.levels[1] ? `Level ${n.levels[0]}` : `Levels ${n.levels[0]} to ${n.levels[1]}`), ...(n.foes ? [h('small', warns(n.foes) ? 'above' : '', SAYS[n.foes])] : [])] : [])]
        : n.type === 'found' ? [h('small', '', n.word), h('strong', '', n.name), ...(n.of ? [h('span', '', `${n.have ?? 0} of ${n.of} found`)] : [])]
        : n.type === 'beaten' ? [h('strong', '', 'Beaten'), h('span', '', 'You keep your coins and your things')]
          : n.type === 'task' ? [h('small', '', titled(n)), h('strong', '', n.name), ...[this.after(n)].flatMap((x) => (x ? [h('span', '', x)] : []))] : [];
    this.stands = n; this.mmo.banner = true; this.toast.className = `mmo-toast on ${n.type}`; this.toast.replaceChildren(...rows); this.under = n.type === 'task' ? this.toast.querySelector('span') : null; this.toastLeft = n.type === 'level' ? 3.4 : NOTICE_SECONDS;
  }
}
