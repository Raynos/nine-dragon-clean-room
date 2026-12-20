// The readout of the fight and of the hero, which every screen has: the bar of what can be done now, with the health in its
// middle (at a desk), the same health between the thumbs (on a phone), whoever the fight is with, and what came in lately.
// Where each stands is ui/skin.css. A thumb has its own buttons (ui/touch.ts), so the bar's slots are a desk's alone.
import { WEAPONS } from '../combat/data';
import type { Fight } from '../combat/fight';
import { keyName, USUAL, type Deed } from '../core/keys';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
import { deed, icon, type DeedId, type IconId } from '../ui/icons';
import { openScreen, type ScreenId } from '../ui/screen';
import { settings } from '../ui/settings';
import type { Game } from './game';

/** What the fight says beside what it always had: the skills, the parry, the broken guard. Any of it may not be there yet */
export interface Skill { id: string; name: string; deed: string; level?: number; /** in a sentence */ what?: string; /** seconds until it can be used again, and of how many */ left: number; cooldown: number }
export interface Skilled { skills?: readonly Skill[]; ultimate?: { id: string; name: string; deed: string; level?: number; what?: string; /** 0 to 1 */ charge: number } | null; /** Cut finishes this one now */ finish?: unknown; /** Cut is a counter now */ counter?: number }
export interface Read { stagger?: number; broken?: boolean; rank?: 'common' | 'elite' | 'rare' | 'boss' }

/** a thing to do: its picture, its word, the key or the side of the mouse that does it, and which side of the health it is on */
export interface Slot { id: string; icon: DeedId; name: string; side: 'left' | 'right'; deed?: string; mouse?: 'left' | 'right'; /** can it be done now? */ ready: boolean; /** it is on, or it is the moment for it */ lit?: boolean; count?: string; /** 1 to 0: how much of the wait is left */ wait?: number }

const SKILL: Record<string, DeedId> = { rise: 'swallow', reversal: 'gale', sweep: 'thunder', ultimate: 'dragon', gale: 'gale', swallow: 'swallow', thunder: 'thunder', dragon: 'dragon' };
/** the buttons' side of it: the same for a thumb and for a key */
export function skillsOf(f: Skilled): Slot[] {
  const out = (f.skills ?? []).map((s): Slot => ({ id: s.id, icon: SKILL[s.id] ?? 'heavy', name: s.name, side: 'left', deed: s.deed, ready: s.left <= 0, wait: s.cooldown > 0 ? Math.max(0, s.left / s.cooldown) : 0, count: s.left > 0 ? `${Math.ceil(s.left)}` : undefined }));
  if (f.ultimate) out.push({ id: f.ultimate.id, icon: SKILL[f.ultimate.id] ?? 'dragon', name: f.ultimate.name, side: 'left', deed: f.ultimate.deed, ready: f.ultimate.charge >= 1, lit: f.ultimate.charge >= 1, wait: 1 - f.ultimate.charge });
  return out;
}

/** what the bar shows now. Nothing that cannot be had yet: the bow comes with its level, the second blade with its own */
export function slots(fight: Fight): Slot[] {
  const f = fight.fighter, h = fight.hero, up = h.stamina >= h.dodgeCost, w = f.weapon, bow = w.kind === 'ranged', out: Slot[] = [];
  const cut = f.finish ? 'Finish' : f.counter > 0 ? 'Counter' : f.follow, grab = f.grab;
  if (bow) out.push(
    { id: 'fire', icon: 'fire', name: 'Shoot', side: 'left', mouse: 'left', ready: f.reloading <= 0 && f.ammo > 0, count: `${f.ammo}` },
    { id: 'aim', icon: 'aim', name: 'Aim', side: 'left', mouse: 'right', ready: true, lit: f.aiming },
    { id: 'reload', icon: 'reload', name: 'Load', side: 'left', deed: 'reload', ready: f.ammo < w.mag, lit: f.reloading > 0 },
  ); else out.push(
    { id: 'attack', icon: cut === 'Chase' ? 'chase' : cut === 'Slam' ? 'slam' : 'cut', name: cut ?? 'Cut', side: 'left', mouse: 'left', ready: true, lit: !!cut },
    { id: 'heavy', icon: 'heavy', name: 'Heavy', side: 'left', mouse: 'right', ready: up },
  );
  if (!bow) out.push({ id: 'parry', icon: 'parry', name: 'Parry', side: 'left', deed: 'parry', ready: true });
  out.push(...skillsOf(f));
  out.push(
    { id: 'dodge', icon: 'dodge', name: 'Dodge', side: 'right', deed: 'dodge', ready: up },
    { id: 'jump', icon: 'jump', name: 'Jump', side: 'right', deed: 'jump', ready: true },
    { id: 'grapple', icon: grab ? 'throw' : 'grapple', name: grab ? 'Throw' : 'Hook', side: 'right', deed: 'grapple', ready: !!grab || h.hook !== null || f.hookFoe !== null, lit: !!grab || h.hook !== null },
  );
  if (f.has('crossbow')) out.push({ id: 'holster', icon: bow ? 'blade' : 'bow', name: bow ? 'Blade' : f.ranged === 'crossbow' ? 'Bow' : WEAPONS[f.ranged].name, side: 'right', deed: 'holster', ready: true });
  if (f.has('butterfly') && !bow) out.push({ id: 'nextMelee', icon: 'swap', name: 'Swap', side: 'right', deed: 'nextMelee', ready: true });
  if (f.has('firework') && bow) out.push({ id: 'nextRanged', icon: 'swap', name: 'Swap ranged', side: 'right', deed: 'nextRanged', ready: true });
  return out;
}

/** whom a fight is with: whoever was struck last, for a while; then whoever is about to strike; then the nearest awake */
export class Opponent {
  private last: Foe | null = null;
  private since = 0;
  constructor(private readonly fight: Fight) { fight.on((e) => { if (e.type === 'hit') { this.last = e.hit.foe; this.since = fight.time; } }); }
  now(): Foe | null {
    const { fight } = this, p = fight.hero.pos, far = (f: Foe): number => Math.hypot(f.pos.x - p.x, f.pos.y - p.y, f.pos.z - p.z);
    // (one who has just fallen is shown falling)
    if (this.last && fight.time - this.since < (this.last.alive ? 5 : 1) && far(this.last) < 30) return this.last;
    const awake = fight.foes.filter((f) => f.open && f.awake && !f.sparring && far(f) < 30);
    return awake.find((f) => f.act && !f.act.tell.struck) ?? awake.sort((a, b) => far(a) - far(b))[0] ?? null;
  }
}

/** how hard a foe of that level is for a hero of this: the colour of the number beside the name */
export const threat = (foe: number, hero: number): 'grey' | 'green' | 'yellow' | 'orange' | 'red' => { const d = foe - hero; return d <= -4 ? 'grey' : d <= -2 ? 'green' : d <= 0 ? 'yellow' : d <= 2 ? 'orange' : 'red'; };

/** what came in lately, at the foot of a desk: the newest last, the same kind added up while it is fresh */
export class Feed {
  readonly lines: { kind: string; n: number; text: string; at: number }[] = [];
  constructor(private readonly most = 5, private readonly stays = 9) {}
  add(kind: string, text: string, now: number, n = 0): void {
    const last = this.lines[this.lines.length - 1];
    if (n && last?.kind === kind && now - last.at < 1.5) { last.n += n; last.at = now; last.text = text; } else this.lines.push({ kind, n, text, at: now });
    if (this.lines.length > this.most) this.lines.shift();
  }
  html(now: number): string { return this.lines.filter((l) => now - l.at < this.stays).map((l) => `<li class="${l.kind}">${l.n ? `<b>+${l.n}</b> ` : ''}${l.text}</li>`).join(''); }
}

const SCREENS: readonly (readonly [ScreenId, IconId, string, Deed])[] = [['bag', 'bag', 'Bag', 'bag'], ['character', 'character', 'Courier', 'character'], ['log', 'log', 'Log', 'log'], ['map', 'map', 'Map', 'map']];
const MOUSE = (side: 'left' | 'right'): string => `<kbd class="mouse"><svg viewBox="0 0 18 24" role="img" aria-label="${side} mouse button"><path class="whole" d="M9 2C4 2 2 5 2 9v6c0 4 3 7 7 7s7-3 7-7V9c0-4-2-7-7-7z"/><path class="on" d="${side === 'left' ? 'M9 2C4 2 2 5 2 9v1h7z' : 'M9 2c5 0 7 3 7 7v1H9z'}"/><path d="M9 2C4 2 2 5 2 9v6c0 4 3 7 7 7s7-3 7-7V9c0-4-2-7-7-7zM2 10h14M9 2v8"/></svg></kbd>`;
const keyOf = (deed: string): string => (settings.keys as Record<string, string>)[deed] ?? USUAL[deed as Deed] ?? '';

export class DeskHud {
  private readonly bar = document.createElement('div');
  private readonly life = document.createElement('div');
  private readonly foe = document.createElement('div');
  private readonly more = document.createElement('div');
  private readonly log = document.createElement('ul');
  private readonly els = new Map<string, HTMLElement>();
  private drawn = '';
  private said: Record<string, string> = {};
  private readonly opponent: Opponent;
  readonly feed = new Feed(3,4.5);
  private until = 7;
  private lastSlots = '';

  /** `under`: where the target stands in the page's own order (on a phone it is one of the column under the goal) */
  constructor(root: HTMLElement, under: HTMLElement, private readonly g: Game, pause: () => void) {
    this.opponent = new Opponent(g.fight);
    this.bar.className = 'deeds';
    this.bar.innerHTML = '<div class="wing left"></div><div class="orb"><div class="blood"><i></i></div><div class="wind"></div><b class="lv"></b><p><b></b><span></span></p></div><div class="wing right"></div><div class="xp" role="img"><i></i></div>';
    this.life.className = 'life';
    this.life.innerHTML = '<b class="lv"></b><div><div class="hp"><i></i><span></span></div><div class="st"><i></i></div></div>';
    this.foe.className = 'foe';
    this.foe.innerHTML = '<header><em></em><b></b></header><div class="bar"><i></i></div><div class="guard"><i></i></div><span></span>';
    this.more.className = 'more';
    this.more.innerHTML = `<button data-do="pause" aria-label="Pause">${icon('menu')}<kbd>Esc</kbd></button>${SCREENS.map(([id, pic, name]) => `<button data-screen="${id}" aria-label="${name}">${icon(pic)}<kbd></kbd></button>`).join('')}`;
    this.more.addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('button');
      if (!b) return;
      b.blur();
      if (b.dataset.screen) openScreen(b.dataset.screen as ScreenId); else pause();
    });
    this.log.className = 'feed';
    under.after(this.foe);
    root.append(this.bar, this.life, this.more, this.log);
    this.more.addEventListener('pointerenter',()=>{this.until=g.time+3.5;});
  }
  private set(el: Element | null, key: string, text: string): void { if (this.said[key] !== text) { this.said[key] = text; el!.textContent = text; } }

  draw(): void {
    const { g } = this, f = g.fight.fighter, touch = document.body.classList.contains('touch'), share = Math.max(0, f.hp / f.maxHp), breath = g.fight.hero.stamina / M.staminaMax, weak = share < 0.3;
    const at = touch ? this.life : this.bar;
    // Keep health and cooldowns anchored during a fight. Outside combat give
    // new actions time to read, then let the street fill the lower frame again.
    const kit = f.weapon.id + '/' + f.level;
    if (kit !== this.lastSlots || g.fight.fighting || f.act || f.aiming || f.parrying>0 ||
        f.reloading>0 || share<1 || breath<.99 || !g.hero.grounded || g.hero.st!=='move') {
      this.lastSlots=kit;
      this.until=Math.max(this.until, g.time+3.5);
    }
    const quiet=g.time>this.until && !f.skills.some(s=>s.left>0);
    at.classList.toggle('resting',quiet);
    this.more.classList.toggle('resting',quiet);
    this.log.classList.toggle('under-note',!!g.note);
    this.set(at.querySelector('.lv'), `lv${touch}`, `${f.level}`);
    at.classList.toggle('weak', weak);
    if (touch) {
      this.life.querySelector<HTMLElement>('.hp i')!.style.width = `${100 * share}%`;
      this.set(this.life.querySelector('.hp span'), 'hp', `${Math.ceil(Math.max(0, f.hp))} / ${f.maxHp}`);
      this.life.querySelector<HTMLElement>('.st i')!.style.width = `${100 * breath}%`;
      this.life.querySelector<HTMLElement>('.st')!.style.opacity = breath < 0.99 ? '1' : '0';
    } else {
      this.meter('hp',share);this.meter('st',breath);this.meter('xp',g.progress.share);
      this.set(this.bar.querySelector('.orb p b'), 'orb', `${Math.ceil(Math.max(0, f.hp))}`); this.set(this.bar.querySelector('.orb p span'), 'most', `/ ${f.maxHp}`);
      this.slots();
      const now = this.feed.html(g.time);
      if (this.said.feed !== now) this.log.innerHTML = this.said.feed = now;
    }
    this.target(g.box || g.shop || g.framed ? null : this.opponent.now());
  }

  private meter(id:string,fraction:number):void {
    const value=fraction.toFixed(3), key='meter-'+id;
    if(this.said[key]!==value){this.said[key]=value;this.bar.style.setProperty('--'+id,value);}
  }
  private slots(): void {
    const list = slots(this.g.fight), key = (s: Slot): string => (s.mouse ? MOUSE(s.mouse) : `<kbd>${keyName(keyOf(s.deed!))}</kbd>`);
    const now = `${list.map((s) => `${s.id}${s.icon}${s.name}${s.deed ? keyOf(s.deed) : ''}`).join()}|${SCREENS.map((s) => settings.keys[s[3]]).join()}`;
    if (now !== this.drawn) {
      this.drawn = now;
      for (const side of ['left', 'right'] as const) this.bar.querySelector(`.wing.${side}`)!.innerHTML = list.filter((s) => s.side === side).map((s) => `<div class="slot" data-slot="${s.id}" role="img" aria-label="${s.name}">${deed(s.icon)}<i></i><em></em>${key(s)}</div>`).join('');
      this.els.clear();
      for (const el of this.bar.querySelectorAll<HTMLElement>('.slot')) this.els.set(el.dataset.slot!, el);
      this.more.querySelectorAll('[data-screen] kbd').forEach((k, i) => { k.textContent = keyName(settings.keys[SCREENS[i][3]]); });
    }
    for (const s of list) {
      const el = this.els.get(s.id)!, count = el.querySelector('em')!;
      el.classList.toggle('off', !s.ready); el.classList.toggle('lit', !!s.lit);
      const wait = (s.wait ?? 0).toFixed(2);
      if (el.dataset.wait !== wait) { el.dataset.wait = wait; el.style.setProperty('--wait', wait); }
      if (count.textContent !== (s.count ?? '')) count.textContent = s.count ?? '';
    }
  }

  /** is it this one whose name, health and blow are written there? */
  shows(f: Foe): boolean { return this.opponent.now() === f; }
  private target(foe: Foe | null): void {
    this.foe.classList.toggle('on', foe !== null);
    if (!foe) return;
    const r = foe as unknown as Read, rank = r.rank ?? (foe.kind.elite ? 'elite' : foe.rare ? 'rare' : 'common'), act = foe.act && !foe.act.tell.struck ? foe.act.tell.attack.name : '';
    this.set(this.foe.querySelector('header b'), 'foe', foe.name);
    this.set(this.foe.querySelector('header em'), 'foelv', `${foe.level}`);
    const says = !foe.alive ? 'Beaten' : r.broken ? 'Broken: strike now' : act || (rank === 'common' ? '' : rank[0].toUpperCase() + rank.slice(1));
    this.set(this.foe.querySelector('span'), 'foesays', says);
    const cls = `foe on ${rank} ${threat(foe.level, this.g.fight.fighter.level)}${act ? ' acts' : ''}${r.broken ? ' broken' : ''}`;
    if (this.foe.className !== cls) this.foe.className = cls;
    this.foe.querySelector<HTMLElement>('.bar i')!.style.width = `${(100 * Math.max(0, foe.hp)) / foe.maxHp}%`;
    // (none, until the fight keeps one for this foe)
    const held = typeof r.stagger === 'number', guard = this.foe.querySelector<HTMLElement>('.guard')!;
    guard.style.display = held ? '' : 'none';
    if (held) (guard.firstElementChild as HTMLElement).style.width = `${100 * (r.broken ? 1 : r.stagger!)}%`;
  }
}
