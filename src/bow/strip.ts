import { WEAPONS } from '../combat/data';
import type { Input } from '../core/input';
import { press, type WayId } from '../core/sheet';
import { h, put, say } from '../mmo/hud/dom';
import { settings } from '../ui/settings';
import { MAGAZINE, type Arc } from './arc';
import './strip.css';

/** Use the same slots, hand and button names that actually take the press. */
export function inHand(id: WayId, drawn: boolean): WayId {
  if (!drawn) return id;
  return id === 'attack' ? 'fire' : id === 'heavy' ? 'aim' : id === 'parry' ? 'reload' : id;
}

export class ArcStrip {
  private readonly key = h('kbd');
  private readonly action = h('span');
  private readonly change = h('div', 'arc-change', this.key, this.action);
  private readonly rounds = Array.from({ length: MAGAZINE }, () => h('i'));
  private readonly rack = h('div', 'arc-rack', ...this.rounds);
  private readonly note = h('span', 'arc-note');
  private readonly reticle = h('div', 'arc-reticle', h('i'), h('i'), h('i'), h('i'), h('b'));
  readonly root = h('div', 'arc-strip', this.change, this.reticle, this.rack, this.note);
  constructor() { this.root.hidden = true; }
  draw(arc: Arc | undefined, input: Input): void {
    if (!arc?.ready || input.blocked) {
      if (!this.root.hidden) this.root.hidden = true;
      return;
    }
    if (this.root.hidden) this.root.hidden = false;
    const f = arc.fight.fighter, { drawn, tension, banked } = arc, thumb = input.device === 'touch';
    const ready = tension >= 1;
    this.root.classList.toggle('up', drawn);
    this.root.classList.toggle('wound', ready);
    this.root.classList.toggle('aside', !!banked);
    this.root.classList.toggle('thumb', thumb);
    say(this.key, thumb ? '' : press('holster', input.device, settings.keys).caps.join('+'));
    say(this.action, drawn ? 'Stow' : 'Arc');
    put(this.reticle, '--spread', (15 - tension * 8).toFixed(1) + 'px');
    const fill = f.reloading ? (1 - f.reloading / WEAPONS.crossbow.reload) * MAGAZINE : f.ammo;
    this.rounds.forEach((el, i) => put(el, '--bolt', Math.max(0, Math.min(1, fill - i)).toFixed(2)));
    say(this.note, banked ? 'String held' : !drawn ? '' : f.reloading ? 'Reloading' : ready ? 'Release' :
      thumb && f.ammo < MAGAZINE && !tension ? 'Hold sights to reload' : '');
  }
}
