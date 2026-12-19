// What a player at a desk sees beside the facts every screen has (game/hud.ts): a bar of what can be done now, each with
// its picture and its key; the screens and theirs; and whoever the fight is with, by name, level and health. A thumb has
// its buttons instead (ui/touch.ts), and none of this.
import { WEAPONS } from '../combat/data';
import type { Fight } from '../combat/fight';
import { keyName, type Deed } from '../core/keys';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
import { icon, type IconId } from '../ui/icons';
import { openScreen, type ScreenId } from '../ui/screen';
import { settings } from '../ui/settings';
import type { Game } from './game';

/** a thing to do: its picture, its word, the key or the side of the mouse that does it */
export interface Slot { id: string; icon: IconId; name: string; deed?: Deed; mouse?: 'left' | 'right'; /** can it be done now? */ ready: boolean; /** it is on */ lit?: boolean; count?: string }

/** what the bar shows now. Nothing that cannot be had yet: the bow comes with its level, the second blade with its own */
export function slots(fight: Fight): Slot[] {
  const f = fight.fighter, h = fight.hero, up = h.stamina >= M.dodgeCost, bow = f.drawn === 'ranged', out: Slot[] = [];
  if (bow) out.push(
    { id: 'fire', icon: 'fire', name: 'Shoot', mouse: 'left', ready: f.reloading <= 0 && f.ammo > 0, count: `${f.ammo}` },
    { id: 'aim', icon: 'aim', name: 'Aim', mouse: 'right', ready: true, lit: f.aiming },
    { id: 'reload', icon: 'swap', name: 'Load', deed: 'reload', ready: f.ammo < WEAPONS.crossbow.mag, lit: f.reloading > 0 },
  ); else out.push(
    { id: 'attack', icon: 'cut', name: 'Cut', mouse: 'left', ready: true },
    { id: 'heavy', icon: 'heavy', name: 'Heavy', mouse: 'right', ready: up },
  );
  if (f.has('crossbow')) out.push({ id: 'holster', icon: bow ? 'blade' : 'bow', name: bow ? 'Blade' : 'Bow', deed: 'holster', ready: true });
  if (f.has('butterfly') && !bow) out.push({ id: 'nextMelee', icon: 'swap', name: 'Swap', deed: 'nextMelee', ready: true });
  out.push(
    { id: 'grapple', icon: 'grapple', name: 'Hook', deed: 'grapple', ready: h.hook !== null || f.hookFoe !== null, lit: h.hook !== null },
    { id: 'dodge', icon: 'dodge', name: 'Dodge', deed: 'dodge', ready: up },
    { id: 'jump', icon: 'jump', name: 'Jump', deed: 'jump', ready: true },
  );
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

const SCREENS: readonly (readonly [ScreenId, IconId | 'map', string, Deed])[] = [['map', 'map', 'Map', 'map'], ['character', 'character', 'Courier', 'character'], ['bag', 'bag', 'Bag', 'bag'], ['log', 'log', 'Log', 'log']];
const MOUSE = (side: 'left' | 'right'): string => `<svg class="mouse" viewBox="0 0 18 24" role="img" aria-label="${side} mouse button"><rect x="2" y="2" width="14" height="20" rx="7"/><path class="on" d="${side === 'left' ? 'M9 2C4 2 2 5 2 9v1h7z' : 'M9 2c5 0 7 3 7 7v1H9z'}"/><path d="M2 10h14M9 2v8"/></svg>`;

export class DeskHud {
  private readonly bar = document.createElement('div');
  private readonly foe = document.createElement('div');
  private readonly els = new Map<string, HTMLElement>();
  private drawn = '';
  private named: Foe | null = null;
  private readonly opponent: Opponent;

  constructor(root: HTMLElement, private readonly g: Game) {
    this.opponent = new Opponent(g.fight);
    this.bar.className = 'deeds';
    this.foe.className = 'foe';
    this.foe.innerHTML = '<div><b></b><span></span></div><div class="bar"><i></i></div>';
    const more = document.createElement('div');
    more.className = 'more';
    more.innerHTML = SCREENS.map(([id, pic, name]) => `<button data-screen="${id}" aria-label="${name}">${pic === 'map' ? '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/></svg>' : icon(pic)}<kbd></kbd></button>`).join('');
    more.addEventListener('click', (e) => { const id = (e.target as Element).closest<HTMLElement>('[data-screen]')?.dataset.screen; if (id) { (document.activeElement as HTMLElement | null)?.blur(); openScreen(id as ScreenId); } });
    this.more = more;
    root.append(this.foe, this.bar, more);
  }
  private readonly more: HTMLElement;

  draw(): void {
    if (document.body.classList.contains('touch')) return;
    const list = slots(this.g.fight), key = (s: Slot): string => (s.mouse ? MOUSE(s.mouse) : `<kbd>${keyName(settings.keys[s.deed!])}</kbd>`);
    const now = `${list.map((s) => `${s.id}${s.icon}${s.deed ? settings.keys[s.deed] : ''}`).join()}|${SCREENS.map((s) => settings.keys[s[3]]).join()}`;
    if (now !== this.drawn) {
      this.drawn = now;
      this.bar.innerHTML = list.map((s) => `<div data-slot="${s.id}">${icon(s.icon)}<em></em>${key(s)}<span>${s.name}</span></div>`).join('');
      this.els.clear();
      for (const el of this.bar.children) this.els.set((el as HTMLElement).dataset.slot!, el as HTMLElement);
      this.more.querySelectorAll('kbd').forEach((k, i) => { k.textContent = keyName(settings.keys[SCREENS[i][3]]); });
    }
    for (const s of list) {
      const el = this.els.get(s.id)!, count = el.querySelector('em')!;
      el.classList.toggle('off', !s.ready); el.classList.toggle('lit', !!s.lit);
      if (count.textContent !== (s.count ?? '')) count.textContent = s.count ?? '';
    }
    const foe = this.g.box || this.g.shop || this.g.framed ? null : this.opponent.now();
    this.foe.classList.toggle('on', foe !== null);
    if (!foe) { this.named = null; return; }
    if (foe !== this.named) {
      this.named = foe;
      this.foe.querySelector('b')!.textContent = foe.name;
      this.foe.querySelector('span')!.textContent = `Level ${foe.level}`;
      this.foe.classList.toggle('strong', !!foe.kind.elite || foe.rare);
    }
    this.foe.querySelector<HTMLElement>('i')!.style.width = `${(100 * Math.max(0, foe.hp)) / foe.maxHp}%`;
  }
}
